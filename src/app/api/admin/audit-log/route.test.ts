import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  auth: vi.fn(),
  limit: vi.fn(),
  findMany: vi.fn(),
  count: vi.fn(),
  userFindMany: vi.fn(),
}));

vi.mock("@/lib/admin-access", () => ({ denyUnlessAdminCan: vi.fn(async () => null) }));
vi.mock("@/lib/auth/config", () => ({ auth: mocks.auth }));
vi.mock("@/lib/admin-read-limit", () => ({ enforceAdminReadLimit: mocks.limit }));
vi.mock("@/lib/db", () => ({
  db: {
    adminAuditEvent: { findMany: mocks.findMany, count: mocks.count },
    user: { findMany: mocks.userFindMany },
  },
}));

import { GET } from "./route";

const get = (qs = "") => GET({ nextUrl: new URL(`http://localhost/api/admin/audit-log${qs}`) } as never);

describe("GET /api/admin/audit-log", () => {
  beforeEach(() => {
    Object.values(mocks).forEach((m) => {
      m.mockReset();
    });
    mocks.auth.mockResolvedValue({ user: { id: "a1", role: "ADMIN" } });
    mocks.limit.mockResolvedValue(null);
    mocks.count.mockResolvedValue(1);
    mocks.findMany.mockResolvedValue([
      { id: "e1", actorId: "a1", action: "user.suspend", targetType: "user", targetId: "u1", detail: "why", createdAt: new Date("2026-12-03T10:00:00Z") },
      { id: "e2", actorId: "gone", action: "listing.verify", targetType: "hostel", targetId: "h1", detail: null, createdAt: new Date("2026-12-03T09:00:00Z") },
    ]);
    mocks.userFindMany.mockResolvedValue([{ id: "a1", name: "Sara" }]);
  });

  it("rejects non-admins", async () => {
    mocks.auth.mockResolvedValue({ user: { id: "s", role: "STUDENT" } });
    expect((await get()).status).toBe(403);
  });

  it("names actors and leaves deleted ones null", async () => {
    const body = await (await get()).json();
    expect(body.data[0].actorName).toBe("Sara");
    expect(body.data[1].actorName).toBeNull();
  });

  it("filters by action prefix and rejects unknown groups", async () => {
    await get("?group=users");
    expect(mocks.findMany.mock.calls[0][0].where).toEqual({ action: { startsWith: "user." } });
    expect((await get("?group=bogus")).status).toBe(400);
  });
});
