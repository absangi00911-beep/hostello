/**
 * Nobody may hold a password on an email address they cannot read. These run the
 * real sign-up, sign-in and password handlers against one in-memory database
 * that evaluates each write's `where`.
 */
import { hashSync } from "bcryptjs";
import { NextRequest } from "next/server";
import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => {
  type Row = Record<string, unknown>;
  const store: Record<"user" | "verificationToken" | "passwordResetToken", Row[]> = {
    user: [],
    verificationToken: [],
    passwordResetToken: [],
  };

  function matches(row: Row, where: Row): boolean {
    return Object.entries(where).every(([key, wanted]) => {
      if (key === "OR") return (wanted as Row[]).some((option) => matches(row, option));
      if (wanted === null || typeof wanted !== "object") return row[key] === wanted;
      const condition = wanted as { gt?: Date };
      if (condition.gt) return (row[key] as Date) > condition.gt;
      throw new Error(`Unsupported condition on ${key}`);
    });
  }

  function apply(row: Row, data: Row) {
    for (const [key, value] of Object.entries(data)) {
      const increment = (value as { increment?: number } | null)?.increment;
      row[key] = increment ? (row[key] as number) + increment : value;
    }
  }

  function model(name: keyof typeof store) {
    const find = (where: Row) => store[name].find((row) => matches(row, where));
    const copy = (row: Row | undefined) => (row ? { ...row } : null);
    return {
      findUnique: async ({ where }: { where: Row }) => copy(find(where)),
      findFirst: async ({ where }: { where: Row }) => copy(find(where)),
      create: async ({ data }: { data: Row }) => {
        const row = { id: `${name}-${store[name].length + 1}`, tokenVersion: 0, ...data };
        store[name].push(row);
        return { ...row };
      },
      update: async ({ where, data }: { where: Row; data: Row }) => {
        const row = find(where);
        if (!row) throw new Error(`No ${name} row to update`);
        apply(row, data);
        return { ...row };
      },
      updateMany: async ({ where, data }: { where: Row; data: Row }) => {
        const rows = store[name].filter((row) => matches(row, where));
        rows.forEach((row) => apply(row, data));
        return { count: rows.length };
      },
      deleteMany: async ({ where }: { where: Row }) => {
        const before = store[name].length;
        store[name] = store[name].filter((row) => !matches(row, where));
        return { count: before - store[name].length };
      },
    };
  }

  const db = {
    user: model("user"),
    verificationToken: model("verificationToken"),
    passwordResetToken: model("passwordResetToken"),
    $transaction: async (operation: (tx: unknown) => unknown): Promise<unknown> => operation(db),
  };

  return {
    store,
    db,
    auth: vi.fn(),
    inbox: [] as string[],
    beforeNewHash: { run: null as null | (() => Promise<void>) },
  };
});

vi.mock("@/lib/db", () => ({ db: mocks.db }));
vi.mock("@/lib/auth/config", () => ({ auth: mocks.auth, invalidateLocalSessionCache: vi.fn() }));
vi.mock("@/lib/rate-limit", () => ({
  getIp: vi.fn(() => "203.0.113.50"),
  rateLimit: vi.fn(async () => ({ ok: true, remaining: 1, resetAt: 0 })),
}));
vi.mock("@/lib/operational-logger", () => ({
  createOperationalLogContext: vi.fn(() => ({ request_id: "req_test" })),
  hashOperationalIdentifier: vi.fn(() => "opaque-hash"),
  logOperationalEvent: vi.fn(),
}));
vi.mock("@/lib/email", () => ({ sendEmail: vi.fn(async () => ({ success: true })) }));
vi.mock("@/lib/email-templates/login-otp", () => ({
  loginOtpEmail: ({ code }: { code: string }) => {
    mocks.inbox.push(code);
    return { subject: "code", html: code };
  },
}));
vi.mock("@/lib/email-templates/welcome", () => ({ welcomeEmail: () => ({ subject: "hi", html: "hi" }) }));
vi.mock("bcryptjs", async (importOriginal) => {
  const actual = await importOriginal<typeof import("bcryptjs")>();
  return {
    ...actual,
    // Cheap work factor, and a hook for running another request mid-change.
    hash: vi.fn(async (password: string) => {
      await mocks.beforeNewHash.run?.();
      return actual.hashSync(password, 4);
    }),
  };
});

import { POST as requestCode } from "@/app/api/auth/email-otp/route";
import { POST as confirmCode } from "@/app/api/auth/email-otp/verify/route";
import { POST as resetPassword } from "@/app/api/auth/reset-password/route";
import { POST as signUp } from "@/app/api/auth/signup/route";
import { POST as changePassword } from "@/app/api/profile/change-password/route";
import { authorizeCredentials } from "@/lib/auth/credentials-authorize";
import { hashOneTimeToken } from "@/lib/one-time-token";

const EMAIL = "owner@example.com";
const ATTACKER_PASSWORD = "Attacker-Pass-91x";
const OWNER_PASSWORD = "Owner-Pass-47qz";
const authRequest = new Request("https://hostello.test/api/auth/callback", { method: "POST" });

function post(path: string, body: unknown) {
  return new NextRequest(`https://hostello.test${path}`, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify(body),
  });
}

const signUpForm = (password: string, extra: Record<string, unknown> = {}) =>
  signUp(post("/api/auth/signup", { name: "Someone", email: EMAIL, password, role: "OWNER", ...extra }));
const passwordSignIn = (password: string, email = EMAIL) =>
  authorizeCredentials({ email, password }, authRequest);

/** What only the person reading the mailbox can do. */
async function proveAddress() {
  await requestCode(post("/api/auth/email-otp", { email: EMAIL }));
  const response = await confirmCode(post("/api/auth/email-otp/verify", { email: EMAIL, code: mocks.inbox.at(-1) }));
  return (await response.json()) as { grant: string; needsName: boolean };
}

function existingAccount(overrides: Record<string, unknown> = {}) {
  mocks.store.user = [{
    id: "user-1",
    email: EMAIL,
    name: "Owner",
    avatar: null,
    role: "STUDENT",
    password: hashSync(OWNER_PASSWORD, 4),
    emailVerified: new Date("2026-01-01T00:00:00Z"),
    tokenVersion: 0,
    deletionRequestedAt: null,
    suspendedAt: null,
    ...overrides,
  }];
}

function ownerResetsPassword(password: string) {
  const token = "c".repeat(64);
  mocks.store.passwordResetToken = [{
    id: "reset-1",
    userId: "user-1",
    token: hashOneTimeToken(token),
    usedAt: null,
    expiresAt: new Date(Date.now() + 60_000),
  }];
  return resetPassword(post("/api/auth/reset-password", { token, password }));
}

beforeEach(() => {
  vi.stubEnv("AUTH_SECRET", "test-auth-secret");
  mocks.beforeNewHash.run = null;
  mocks.inbox.length = 0;
  mocks.store.user = [];
  mocks.store.verificationToken = [];
  mocks.store.passwordResetToken = [];
});

describe("registering someone else's address", () => {
  it("creates no account without the code sent to that address", async () => {
    expect((await signUpForm(ATTACKER_PASSWORD)).status).toBe(400);
    expect((await signUpForm(ATTACKER_PASSWORD, { grant: "f".repeat(64) })).status).toBe(400);

    // Asking for a code only puts it in the owner's inbox.
    await requestCode(post("/api/auth/email-otp", { email: EMAIL }));
    const wrong = mocks.inbox[0] === "111111" ? "222222" : "111111";
    expect((await confirmCode(post("/api/auth/email-otp/verify", { email: EMAIL, code: wrong }))).status).toBe(400);

    expect(mocks.store.user).toEqual([]);
    await expect(passwordSignIn(ATTACKER_PASSWORD)).resolves.toBeNull();
  });

  it("gives the address's reader a verified account, using each proof once", async () => {
    const { grant, needsName } = await proveAddress();
    expect(needsName).toBe(true);

    expect((await signUpForm(OWNER_PASSWORD, { grant })).status).toBe(201);
    expect(mocks.store.user).toHaveLength(1);
    expect(mocks.store.user[0].emailVerified).toBeInstanceOf(Date);
    await expect(passwordSignIn(OWNER_PASSWORD, "Owner@Example.com")).resolves.not.toBeNull();

    expect((await signUpForm(ATTACKER_PASSWORD, { grant })).status).toBe(400);
    await expect(passwordSignIn(ATTACKER_PASSWORD)).resolves.toBeNull();
  });

  it("never changes an account that already exists", async () => {
    existingAccount();
    const { grant, needsName } = await proveAddress();
    expect(needsName).toBe(false);

    expect((await signUpForm(ATTACKER_PASSWORD, { grant })).status).toBe(409);

    expect(mocks.store.user).toHaveLength(1);
    await expect(passwordSignIn(OWNER_PASSWORD)).resolves.not.toBeNull();
    await expect(passwordSignIn(ATTACKER_PASSWORD)).resolves.toBeNull();
  });
});

describe("passwords and proven addresses", () => {
  it("refuses a password on an address that was never proven", async () => {
    existingAccount({ emailVerified: null });

    await expect(passwordSignIn(OWNER_PASSWORD)).resolves.toBeNull();
  });

  it("treats a password reset as proof of the address", async () => {
    existingAccount({ emailVerified: null, password: null });

    expect((await ownerResetsPassword(OWNER_PASSWORD)).status).toBe(200);

    expect(mocks.store.user[0].emailVerified).toBeInstanceOf(Date);
    await expect(passwordSignIn(OWNER_PASSWORD)).resolves.not.toBeNull();
  });

  it("does not let a change that was already running overwrite a reset", async () => {
    existingAccount({ password: hashSync(ATTACKER_PASSWORD, 4) });
    mocks.auth.mockResolvedValue({ user: { id: "user-1" } });
    mocks.beforeNewHash.run = async () => {
      mocks.beforeNewHash.run = null;
      await ownerResetsPassword(OWNER_PASSWORD);
    };

    const response = await changePassword(post("/api/profile/change-password", {
      currentPassword: ATTACKER_PASSWORD,
      newPassword: "Second-Pass-55k",
      confirmPassword: "Second-Pass-55k",
    }));

    expect(response.status).toBe(409);
    await expect(passwordSignIn(OWNER_PASSWORD)).resolves.not.toBeNull();
    await expect(passwordSignIn("Second-Pass-55k")).resolves.toBeNull();
  });
});
