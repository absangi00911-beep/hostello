import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  auth: vi.fn(),
  invalidate: vi.fn(),
  findUnique: vi.fn(),
  update: vi.fn(),
  rateLimit: vi.fn(),
}));

vi.mock("@/lib/admin-access", () => ({ denyUnlessAdminCan: vi.fn(async () => null) }));
vi.mock("@/lib/auth/config", () => ({ auth: mocks.auth, invalidateLocalSessionCache: mocks.invalidate }));
vi.mock("@/lib/db", () => ({ db: { user: { findUnique: mocks.findUnique, update: mocks.update } } }));
vi.mock("@/lib/rate-limit", () => ({ rateLimit: mocks.rateLimit }));

import { POST } from "./route";

const call = (id = "u1") =>
  POST(new Request("http://localhost/x", { method: "POST" }) as never, { params: Promise.resolve({ id }) });

describe("POST /api/admin/users/:id/revoke-sessions", () => {
  beforeEach(() => {
    Object.values(mocks).forEach((m) => m.mockReset());
    mocks.auth.mockResolvedValue({ user: { id: "a1", role: "ADMIN" } });
    mocks.rateLimit.mockResolvedValue({ ok: true, resetAt: Date.now() });
    mocks.findUnique.mockResolvedValue({ id: "u1", role: "STUDENT" });
    mocks.update.mockResolvedValue({});
  });

  it("rejects non-admins", async () => {
    mocks.auth.mockResolvedValue({ user: { id: "s1", role: "STUDENT" } });
    expect((await call()).status).toBe(403);
    expect(mocks.update).not.toHaveBeenCalled();
  });

  it("bumps tokenVersion and clears the local cache", async () => {
    expect((await call()).status).toBe(200);
    expect(mocks.update).toHaveBeenCalledWith({ where: { id: "u1" }, data: { tokenVersion: { increment: 1 } } });
    expect(mocks.invalidate).toHaveBeenCalledWith("u1");
  });

  it("refuses to target an admin", async () => {
    mocks.findUnique.mockResolvedValue({ id: "a2", role: "ADMIN" });
    expect((await call("a2")).status).toBe(403);
    expect(mocks.update).not.toHaveBeenCalled();
  });

  it("returns 404 for an unknown user and 429 when rate limited", async () => {
    mocks.findUnique.mockResolvedValue(null);
    expect((await call()).status).toBe(404);
    mocks.rateLimit.mockResolvedValue({ ok: false, resetAt: Date.now() + 5000 });
    expect((await call()).status).toBe(429);
  });
});
