import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  auth: vi.fn(),
  deny: vi.fn(),
  rateLimit: vi.fn(),
  findUnique: vi.fn(),
  count: vi.fn(),
  update: vi.fn(),
  audit: vi.fn(),
}));

vi.mock("@/lib/auth/config", () => ({ auth: mocks.auth }));
vi.mock("@/lib/admin-access", () => ({ denyUnlessAdminCan: mocks.deny }));
vi.mock("@/lib/admin-audit", () => ({ recordAdminAudit: mocks.audit }));
vi.mock("@/lib/rate-limit", () => ({ rateLimit: mocks.rateLimit }));
vi.mock("@/lib/db", () => {
  const tx = { user: { findUnique: mocks.findUnique, count: mocks.count, update: mocks.update } };
  return { db: { $transaction: async (fn: (t: typeof tx) => unknown) => fn(tx) } };
});

import { PATCH } from "./route";

const call = (body: unknown, id = "t1") =>
  PATCH(
    new Request("http://localhost/x", { method: "PATCH", body: JSON.stringify(body) }) as never,
    { params: Promise.resolve({ id }) },
  );

describe("PATCH /api/admin/admins/:id", () => {
  beforeEach(() => {
    Object.values(mocks).forEach((m) => {
      m.mockReset();
    });
    mocks.auth.mockResolvedValue({ user: { id: "a1", role: "ADMIN" } });
    mocks.deny.mockResolvedValue(null);
    mocks.rateLimit.mockResolvedValue({ ok: true, resetAt: Date.now() });
    mocks.findUnique.mockResolvedValue({ id: "t1", role: "ADMIN", adminRole: "MODERATOR" });
    mocks.count.mockResolvedValue(2);
    mocks.update.mockResolvedValue({});
  });

  it("requires the admins.manage permission", async () => {
    const { NextResponse } = await import("next/server");
    mocks.deny.mockResolvedValue(NextResponse.json({ error: "no" }, { status: 403 }));
    expect((await call({ adminRole: "FINANCE" })).status).toBe(403);
    expect(mocks.deny).toHaveBeenCalledWith(expect.anything(), "admins.manage");
    expect(mocks.update).not.toHaveBeenCalled();
  });

  it("rejects non-admins and invalid tiers", async () => {
    mocks.auth.mockResolvedValue({ user: { id: "s1", role: "STUDENT" } });
    expect((await call({ adminRole: "FINANCE" })).status).toBe(403);
    mocks.auth.mockResolvedValue({ user: { id: "a1", role: "ADMIN" } });
    expect((await call({ adminRole: "ROOT" })).status).toBe(400);
    expect((await call({})).status).toBe(400);
  });

  it("changes the tier and records who changed what", async () => {
    expect((await call({ adminRole: "FINANCE" })).status).toBe(200);
    expect(mocks.update).toHaveBeenCalledWith({ where: { id: "t1" }, data: { adminRole: "FINANCE" } });
    expect(mocks.audit).toHaveBeenCalledWith(
      expect.objectContaining({ actorId: "a1", action: "admin.role_change", targetId: "t1", detail: "MODERATOR → FINANCE" }),
    );
  });

  it("never lets an admin change their own tier", async () => {
    expect((await call({ adminRole: "SUPER_ADMIN" }, "a1")).status).toBe(403);
    expect(mocks.update).not.toHaveBeenCalled();
  });

  it("never demotes the last Super admin, but allows it when another remains", async () => {
    mocks.findUnique.mockResolvedValue({ id: "t1", role: "ADMIN", adminRole: "SUPER_ADMIN" });
    mocks.count.mockResolvedValue(0);
    const blocked = await call({ adminRole: "MODERATOR" });
    expect(blocked.status).toBe(409);
    expect((await blocked.json()).error).toMatch(/at least one Super admin/);
    expect(mocks.update).not.toHaveBeenCalled();
    mocks.count.mockResolvedValue(1);
    expect((await call({ adminRole: "MODERATOR" })).status).toBe(200);
  });

  it("only touches existing admin accounts, and refuses no-ops", async () => {
    mocks.findUnique.mockResolvedValue({ id: "t1", role: "STUDENT", adminRole: null });
    expect((await call({ adminRole: "FINANCE" })).status).toBe(409);
    mocks.findUnique.mockResolvedValue(null);
    expect((await call({ adminRole: "FINANCE" })).status).toBe(404);
    mocks.findUnique.mockResolvedValue({ id: "t1", role: "ADMIN", adminRole: "FINANCE" });
    expect((await call({ adminRole: "FINANCE" })).status).toBe(409);
    expect(mocks.update).not.toHaveBeenCalled();
  });

  it("lets an admin with no tier be assigned one", async () => {
    mocks.findUnique.mockResolvedValue({ id: "t1", role: "ADMIN", adminRole: null });
    expect((await call({ adminRole: "MODERATOR" })).status).toBe(200);
    expect(mocks.audit).toHaveBeenCalledWith(expect.objectContaining({ detail: "No tier → MODERATOR" }));
  });
});
