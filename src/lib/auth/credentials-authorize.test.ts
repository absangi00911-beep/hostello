import { createHmac } from "node:crypto";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("bcryptjs", () => ({ compare: vi.fn() }));
vi.mock("@/lib/db", () => ({ db: { user: { findUnique: vi.fn() } } }));
vi.mock("@/lib/rate-limit", () => ({ getIp: vi.fn(), rateLimit: vi.fn() }));
vi.mock("@/lib/operational-logger", () => ({
  createOperationalLogContext: vi.fn(() => ({ request_id: "req_test" })),
  hashOperationalIdentifier: vi.fn(() => "opaque-hash"),
  logOperationalEvent: vi.fn(),
}));

import { authorizeCredentials, CredentialLoginRateLimitError } from "./credentials-authorize";
import { compare } from "bcryptjs";
import { db } from "@/lib/db";
import { getIp, rateLimit } from "@/lib/rate-limit";
import { logOperationalEvent } from "@/lib/operational-logger";

const request = new Request("https://hostello.test/api/auth/callback/credentials", {
  method: "POST",
});

const user = {
  id: "student_1",
  email: "Student@example.com",
  name: "Student",
  password: "hashed-password",
  avatar: null,
  role: "STUDENT",
  emailVerified: new Date("2026-01-01T00:00:00Z"),
  tokenVersion: 2,
};

beforeEach(() => {
  vi.clearAllMocks();
  vi.stubEnv("AUTH_SECRET", "test-auth-secret");
  vi.mocked(getIp).mockReturnValue("203.0.113.10");
  vi.mocked(rateLimit).mockResolvedValue({ ok: true, remaining: 9, resetAt: 0 });
});

afterEach(() => {
  vi.unstubAllEnvs();
});

describe("authorizeCredentials", () => {
  it("rejects malformed credentials before rate-limit or database work", async () => {
    await expect(authorizeCredentials({ email: "not-an-email", password: "short" }, request))
      .resolves.toBeNull();

    expect(rateLimit).not.toHaveBeenCalled();
    expect(db.user.findUnique).not.toHaveBeenCalled();
  });

  it("limits attempts by trusted client IP before account or database work", async () => {
    vi.mocked(rateLimit).mockResolvedValueOnce({ ok: false, remaining: 0, resetAt: 1 });

    await expect(authorizeCredentials({ email: user.email, password: "password123" }, request))
      .rejects.toThrow("Too many login attempts");

    expect(getIp).toHaveBeenCalledWith(request);
    expect(rateLimit).toHaveBeenCalledWith("login-ip:203.0.113.10", {
      limit: 10,
      windowMs: 15 * 60 * 1000,
      failClosed: true,
    });
    expect(rateLimit).toHaveBeenCalledTimes(1);
    expect(db.user.findUnique).not.toHaveBeenCalled();
    expect(logOperationalEvent).toHaveBeenCalledWith(
      "warn",
      "auth.login.throttled",
      expect.objectContaining({ limit_scope: "ip", principal_hash: "opaque-hash", ip_hash: "opaque-hash" }),
      { request_id: "req_test" },
    );
  });

  it("keys the account limit with an HMAC instead of storing the email in the limiter key", async () => {
    const accountKey = createHmac("sha256", "test-auth-secret")
      .update(`${user.email.trim().toLowerCase()}\0${"203.0.113.10"}`)
      .digest("hex");

    await authorizeCredentials({ email: user.email, password: "password123" }, request);

    expect(rateLimit).toHaveBeenNthCalledWith(1, "login-ip:203.0.113.10", {
      limit: 10,
      windowMs: 15 * 60 * 1000,
      failClosed: true,
    });
    expect(rateLimit).toHaveBeenNthCalledWith(2, `login-account:${accountKey}`, {
      limit: 5,
      windowMs: 15 * 60 * 1000,
      failClosed: true,
    });
    expect(JSON.stringify(vi.mocked(rateLimit).mock.calls)).not.toContain(user.email);
  });

  it("uses a separate pseudonymous account bucket for each source IP", async () => {
    const firstIpKey = createHmac("sha256", "test-auth-secret")
      .update(`${user.email.trim().toLowerCase()}\0${"203.0.113.10"}`)
      .digest("hex");
    vi.mocked(getIp).mockReturnValue("203.0.113.11");
    const secondIpKey = createHmac("sha256", "test-auth-secret")
      .update(`${user.email.trim().toLowerCase()}\0${"203.0.113.11"}`)
      .digest("hex");

    await authorizeCredentials({ email: user.email, password: "password123" }, request);

    expect(firstIpKey).not.toBe(secondIpKey);
    expect(rateLimit).toHaveBeenNthCalledWith(2, `login-account:${secondIpKey}`, {
      limit: 5,
      windowMs: 15 * 60 * 1000,
      failClosed: true,
    });
  });

  it("returns the authenticated user only after both limits and password verification pass", async () => {
    vi.mocked(db.user.findUnique).mockResolvedValue(user as never);
    vi.mocked(compare).mockResolvedValue(true);

    await expect(authorizeCredentials({ email: user.email, password: "password123" }, request))
      .resolves.toEqual({
        id: user.id,
        email: user.email,
        name: user.name,
        image: user.avatar,
        role: user.role,
        emailVerified: user.emailVerified,
        tokenVersion: user.tokenVersion,
      });

    expect(db.user.findUnique).toHaveBeenCalledWith({ where: { email: user.email.toLowerCase() } });
    expect(compare).toHaveBeenCalledWith("password123", user.password);
    expect(logOperationalEvent).toHaveBeenCalledWith(
      "info",
      "auth.login.succeeded",
      expect.objectContaining({ role: user.role, principal_hash: "opaque-hash", ip_hash: "opaque-hash" }),
      { request_id: "req_test" },
    );
  });

  it("refuses a password on an address that was never proven", async () => {
    vi.mocked(db.user.findUnique).mockResolvedValue({ ...user, emailVerified: null } as never);
    vi.mocked(compare).mockResolvedValue(true);

    await expect(authorizeCredentials({ email: user.email, password: "password123" }, request))
      .resolves.toBeNull();
  });

  it("looks the account up in lower case, as accounts store it", async () => {
    vi.mocked(db.user.findUnique).mockResolvedValue(user as never);
    vi.mocked(compare).mockResolvedValue(true);

    await authorizeCredentials({ email: "Student@Example.com", password: "password123" }, request);

    expect(db.user.findUnique).toHaveBeenCalledWith({ where: { email: "student@example.com" } });
  });

  it("rejects a suspended account even with the correct password", async () => {
    vi.mocked(db.user.findUnique).mockResolvedValue({ ...user, suspendedAt: new Date() } as never);
    vi.mocked(compare).mockResolvedValue(true);

    await expect(authorizeCredentials({ email: user.email, password: "password123" }, request))
      .resolves.toBeNull();
  });

  it("logs incorrect credentials with a generic reason and no raw email", async () => {
    vi.mocked(db.user.findUnique).mockResolvedValue(user as never);
    vi.mocked(compare).mockResolvedValue(false);

    await expect(authorizeCredentials({ email: user.email, password: "wrong-password" }, request))
      .resolves.toBeNull();

    expect(logOperationalEvent).toHaveBeenCalledWith(
      "warn",
      "auth.login.rejected",
      expect.objectContaining({ reason: "invalid_credentials", principal_hash: "opaque-hash", ip_hash: "opaque-hash" }),
      { request_id: "req_test" },
    );
    expect(JSON.stringify(vi.mocked(logOperationalEvent).mock.calls)).not.toContain(user.email);
  });

  it("performs a password hash check for an unknown account and returns the same rejection", async () => {
    vi.mocked(db.user.findUnique).mockResolvedValue(null as never);
    vi.mocked(compare).mockResolvedValue(false);

    await expect(authorizeCredentials({ email: "unknown@example.com", password: "wrong-password" }, request))
      .resolves.toBeNull();

    expect(compare).toHaveBeenCalledWith("wrong-password", expect.stringMatching(/^\$2[aby]\$12\$/));
    expect(logOperationalEvent).toHaveBeenCalledWith(
      "warn",
      "auth.login.rejected",
      expect.objectContaining({ reason: "invalid_credentials" }),
      { request_id: "req_test" },
    );
  });

  it("exposes a rate_limited code so the client can tell throttling from bad credentials", async () => {
    vi.mocked(rateLimit).mockResolvedValueOnce({ ok: false, remaining: 0, resetAt: 1 });

    const error = await authorizeCredentials(
      { email: user.email, password: "password123" },
      request,
    ).catch((e: unknown) => e);

    expect(error).toBeInstanceOf(CredentialLoginRateLimitError);
    expect((error as CredentialLoginRateLimitError).code).toBe("rate_limited");
    // Must be a CredentialsSignin so Auth.js forwards `code` instead of a generic failure.
    expect((error as { type?: string }).type).toBe("CredentialsSignin");
  });

  it("does not query the account when its attempt limit is exhausted", async () => {
    vi.mocked(rateLimit)
      .mockResolvedValueOnce({ ok: true, remaining: 9, resetAt: 0 })
      .mockResolvedValueOnce({ ok: false, remaining: 0, resetAt: 1 });

    await expect(authorizeCredentials({ email: user.email, password: "password123" }, request))
      .rejects.toThrow("Too many login attempts");

    expect(db.user.findUnique).not.toHaveBeenCalled();
  });

  it("caps attempts against one email across all source IPs", async () => {
    const emailKey = createHmac("sha256", "test-auth-secret")
      .update(`login-email\0${user.email.trim().toLowerCase()}`)
      .digest("hex");

    await authorizeCredentials({ email: user.email, password: "password123" }, request);
    vi.mocked(getIp).mockReturnValue("198.51.100.77");
    await authorizeCredentials({ email: user.email, password: "password123" }, request);

    const emailCalls = vi.mocked(rateLimit).mock.calls.filter(([key]) => String(key).startsWith("login-email:"));
    expect(emailCalls).toHaveLength(2);
    expect(emailCalls[0]).toEqual([`login-email:${emailKey}`, { limit: 30, windowMs: 15 * 60 * 1000, failClosed: true }]);
    // Same key from two different IPs: the bucket is shared, and never contains the raw email.
    expect(emailCalls[1][0]).toBe(emailCalls[0][0]);
    expect(String(emailCalls[0][0])).not.toContain("student");
  });

  it("does not query the account when the cross-IP email limit is exhausted", async () => {
    vi.mocked(rateLimit)
      .mockResolvedValueOnce({ ok: true, remaining: 9, resetAt: 0 })
      .mockResolvedValueOnce({ ok: true, remaining: 4, resetAt: 0 })
      .mockResolvedValueOnce({ ok: false, remaining: 0, resetAt: 1 });

    await expect(authorizeCredentials({ email: user.email, password: "password123" }, request))
      .rejects.toThrow("Too many login attempts");

    expect(db.user.findUnique).not.toHaveBeenCalled();
    expect(compare).not.toHaveBeenCalled();
    expect(logOperationalEvent).toHaveBeenCalledWith(
      "warn",
      "auth.login.throttled",
      expect.objectContaining({ limit_scope: "email" }),
      { request_id: "req_test" },
    );
  });
});
