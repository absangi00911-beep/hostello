import { beforeEach, describe, expect, it, vi } from "vitest";
import { NextRequest } from "next/server";

const mocks = vi.hoisted(() => {
  const tx = {
    verificationToken: { deleteMany: vi.fn() },
    user: { findUnique: vi.fn(), create: vi.fn() },
  };
  return {
    tx,
    transaction: vi.fn(),
    hash: vi.fn(),
    rateLimit: vi.fn(),
    sendEmail: vi.fn(),
    welcomeEmail: vi.fn(() => ({ subject: "Welcome", html: "Welcome" })),
  };
});

vi.mock("@/lib/db", () => ({ db: { $transaction: mocks.transaction } }));
vi.mock("bcryptjs", () => ({ hash: mocks.hash }));
vi.mock("@/lib/rate-limit", () => ({ rateLimit: mocks.rateLimit, getIp: vi.fn(() => "203.0.113.21") }));
vi.mock("@/lib/email", () => ({ sendEmail: mocks.sendEmail }));
vi.mock("@/lib/email-templates/welcome", () => ({ welcomeEmail: mocks.welcomeEmail }));

import { POST } from "@/app/api/auth/signup/route";
import { hashOneTimeToken } from "@/lib/one-time-token";

const GRANT = "a".repeat(64);
const FORM = {
  name: "A Student",
  email: "Student@Example.com",
  password: "A-secure-password-123",
  role: "STUDENT",
};

function signup(body: Record<string, unknown> = { ...FORM, grant: GRANT }) {
  return POST(new NextRequest("https://hostello.test/api/auth/signup", {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify(body),
  }));
}

describe("POST /api/auth/signup", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mocks.rateLimit.mockResolvedValue({ ok: true, remaining: 4, resetAt: Date.now() + 60_000 });
    mocks.transaction.mockImplementation(async (operation) => operation(mocks.tx));
    mocks.tx.verificationToken.deleteMany.mockResolvedValue({ count: 1 });
    mocks.tx.user.findUnique.mockResolvedValue(null);
    mocks.tx.user.create.mockResolvedValue({ name: FORM.name, email: "student@example.com", role: "STUDENT" });
    mocks.hash.mockResolvedValue("password-hash");
    mocks.sendEmail.mockResolvedValue({ success: true });
  });

  it("creates nothing without proof that the emailed code was entered", async () => {
    const response = await signup(FORM);

    expect(response.status).toBe(400);
    expect(await response.json()).toMatchObject({ code: "email_proof_required" });
    expect(mocks.transaction).not.toHaveBeenCalled();
    expect(mocks.hash).not.toHaveBeenCalled();
  });

  it("creates nothing when the proof is wrong, used or expired", async () => {
    mocks.tx.verificationToken.deleteMany.mockResolvedValue({ count: 0 });

    const response = await signup();

    expect(response.status).toBe(400);
    expect(await response.json()).toMatchObject({ code: "email_proof_required" });
    // Without proof, nothing is looked up, so nothing is revealed about the address.
    expect(mocks.tx.user.findUnique).not.toHaveBeenCalled();
    expect(mocks.tx.user.create).not.toHaveBeenCalled();
  });

  it("consumes the proof for that address and creates a verified account in lower case", async () => {
    const response = await signup();

    expect(response.status).toBe(201);
    expect(mocks.tx.verificationToken.deleteMany).toHaveBeenCalledWith({
      where: {
        identifier: "email-login-grant:student@example.com",
        token: hashOneTimeToken(GRANT),
        expires: { gt: expect.any(Date) },
      },
    });
    expect(mocks.tx.user.create).toHaveBeenCalledWith(expect.objectContaining({
      data: {
        name: FORM.name,
        email: "student@example.com",
        password: "password-hash",
        phone: null,
        role: "STUDENT",
        emailVerified: expect.any(Date),
      },
    }));
    await vi.waitFor(() => expect(mocks.sendEmail)
      .toHaveBeenCalledWith(expect.objectContaining({ to: "student@example.com" })));
  });

  it("leaves an existing account alone", async () => {
    mocks.tx.user.findUnique.mockResolvedValue({ id: "user-9" });

    const response = await signup();

    expect(response.status).toBe(409);
    expect(await response.json()).toMatchObject({ code: "account_exists" });
    expect(mocks.tx.user.create).not.toHaveBeenCalled();
    expect(mocks.sendEmail).not.toHaveBeenCalled();
  });

  it("answers 409 when two proven requests race for one address", async () => {
    mocks.tx.user.create.mockRejectedValue(Object.assign(new Error("unique"), { code: "P2002" }));

    const response = await signup();

    expect(response.status).toBe(409);
  });

  it("rejects an invalid form before spending the proof", async () => {
    vi.spyOn(console, "error").mockImplementation(() => {});

    const response = await signup({ ...FORM, password: "short", grant: GRANT });

    expect(response.status).toBe(400);
    expect(mocks.transaction).not.toHaveBeenCalled();
  });
});
