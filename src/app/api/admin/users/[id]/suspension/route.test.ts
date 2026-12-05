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

const call = (body: unknown, id = "u1") =>
  POST(
    new Request("http://localhost/x", { method: "POST", body: JSON.stringify(body) }) as never,
    { params: Promise.resolve({ id }) },
  );

describe("POST /api/admin/users/:id/suspension", () => {
  beforeEach(() => {
    Object.values(mocks).forEach((m) => m.mockReset());
    mocks.auth.mockResolvedValue({ user: { id: "a1", role: "ADMIN" } });
    mocks.rateLimit.mockResolvedValue({ ok: true, resetAt: Date.now() });
    mocks.findUnique.mockResolvedValue({ id: "u1", role: "OWNER", suspendedAt: null });
    mocks.update.mockResolvedValue({});
  });

  it("rejects non-admins", async () => {
    mocks.auth.mockResolvedValue({ user: { id: "s1", role: "OWNER" } });
    expect((await call({ action: "restore" })).status).toBe(403);
    expect(mocks.update).not.toHaveBeenCalled();
  });

  it("requires a reason to suspend", async () => {
    expect((await call({ action: "suspend" })).status).toBe(400);
    expect((await call({ action: "suspend", reason: "ab" })).status).toBe(400);
    expect(mocks.update).not.toHaveBeenCalled();
  });

  it("suspends, records who and why, and revokes sessions in one write", async () => {
    expect((await call({ action: "suspend", reason: "Fake listings" })).status).toBe(200);
    const data = mocks.update.mock.calls[0][0].data;
    expect(data.suspendedReason).toBe("Fake listings");
    expect(data.suspendedById).toBe("a1");
    expect(data.suspendedAt).toBeInstanceOf(Date);
    expect(data.tokenVersion).toEqual({ increment: 1 });
    expect(mocks.invalidate).toHaveBeenCalledWith("u1");
  });

  it("restores a suspended account", async () => {
    mocks.findUnique.mockResolvedValue({ id: "u1", role: "OWNER", suspendedAt: new Date() });
    expect((await call({ action: "restore" })).status).toBe(200);
    expect(mocks.update.mock.calls[0][0].data).toEqual({
      suspendedAt: null,
      suspendedReason: null,
      suspendedById: null,
    });
  });

  it("refuses admins and yourself, and double actions", async () => {
    mocks.findUnique.mockResolvedValue({ id: "a2", role: "ADMIN", suspendedAt: null });
    expect((await call({ action: "suspend", reason: "test reason" }, "a2")).status).toBe(403);
    mocks.findUnique.mockResolvedValue({ id: "u1", role: "OWNER", suspendedAt: new Date() });
    expect((await call({ action: "suspend", reason: "test reason" })).status).toBe(409);
    mocks.findUnique.mockResolvedValue({ id: "u1", role: "OWNER", suspendedAt: null });
    expect((await call({ action: "restore" })).status).toBe(409);
    expect(mocks.update).not.toHaveBeenCalled();
  });
});
