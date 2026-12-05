import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  auth: vi.fn(),
  limit: vi.fn(),
  userFind: vi.fn(),
  userFindMany: vi.fn(),
  bookingFind: vi.fn(),
  bookingCount: vi.fn(),
  hostelFind: vi.fn(),
  hostelCount: vi.fn(),
  reviewCount: vi.fn(),
  jobFind: vi.fn(),
  auditFind: vi.fn(),
}));

vi.mock("@/lib/admin-access", () => ({ denyUnlessAdminCan: vi.fn(async () => null) }));
vi.mock("@/lib/auth/config", () => ({ auth: mocks.auth }));
vi.mock("@/lib/admin-read-limit", () => ({ enforceAdminReadLimit: mocks.limit }));
vi.mock("@/lib/db", () => ({
  db: {
    user: { findUnique: mocks.userFind, findMany: mocks.userFindMany },
    booking: { findMany: mocks.bookingFind, count: mocks.bookingCount },
    hostel: { findMany: mocks.hostelFind, count: mocks.hostelCount },
    review: { count: mocks.reviewCount },
    accountDeletionJob: { findUnique: mocks.jobFind },
    adminAuditEvent: { findMany: mocks.auditFind },
  },
}));

import { GET } from "./route";

const get = (id = "u1") => GET(new Request("http://localhost/x"), { params: Promise.resolve({ id }) });

describe("GET /api/admin/users/:id", () => {
  beforeEach(() => {
    Object.values(mocks).forEach((m) => {
      m.mockReset();
    });
    mocks.auth.mockResolvedValue({ user: { id: "a1", role: "ADMIN" } });
    mocks.limit.mockResolvedValue(null);
    mocks.userFind.mockResolvedValue({
      id: "u1", name: "Sana", email: "sana@example.test", role: "OWNER", city: "Lahore",
      emailVerified: new Date(), studentVerified: false, verificationStatus: "NONE",
      createdAt: new Date("2026-10-01T00:00:00Z"), deletionRequestedAt: null,
      suspendedAt: new Date("2026-12-01T00:00:00Z"), suspendedReason: "Fake photos", suspendedById: "a1",
    });
    mocks.bookingFind.mockResolvedValue([]);
    mocks.bookingCount.mockResolvedValue(0);
    mocks.hostelFind.mockResolvedValue([{ id: "h1", name: "Green", status: "ACTIVE", featured: true, city: "Lahore" }]);
    mocks.hostelCount.mockResolvedValue(1);
    mocks.reviewCount.mockResolvedValue(2);
    mocks.jobFind.mockResolvedValue(null);
    mocks.auditFind.mockResolvedValue([
      { id: "e1", action: "user.suspend", actorId: "a1", detail: "Fake photos", createdAt: new Date("2026-12-01T00:00:00Z") },
      { id: "e2", action: "user.restore", actorId: "gone", detail: null, createdAt: new Date("2026-11-01T00:00:00Z") },
    ]);
    mocks.userFindMany.mockResolvedValue([{ id: "a1", name: "Admin Ali" }]);
  });

  it("rejects non-admins and unknown users", async () => {
    mocks.auth.mockResolvedValue({ user: { id: "s", role: "STUDENT" } });
    expect((await get()).status).toBe(403);
    mocks.auth.mockResolvedValue({ user: { id: "a1", role: "ADMIN" } });
    mocks.userFind.mockResolvedValue(null);
    expect((await get()).status).toBe(404);
  });

  it("returns the account, activity, who suspended it and the admin history", async () => {
    const body = await (await get()).json();
    expect(body.data).toMatchObject({
      name: "Sana", suspended: true, suspendedReason: "Fake photos", suspendedByName: "Admin Ali",
      counts: { bookings: 0, hostels: 1, reviews: 2 },
    });
    expect(body.data.hostels[0]).toMatchObject({ name: "Green", featured: true });
    expect(body.data.history[0]).toMatchObject({ actorName: "Admin Ali", detail: "Fake photos" });
    expect(body.data.history[1].actorName).toBeNull();
  });

  it("scopes every query to this user and returns no phone or document fields", async () => {
    const body = await (await get("u1")).json();
    expect(mocks.bookingFind.mock.calls[0][0].where).toEqual({ userId: "u1" });
    expect(mocks.hostelFind.mock.calls[0][0].where).toEqual({ ownerId: "u1" });
    expect(mocks.auditFind.mock.calls[0][0].where).toEqual({ targetType: "user", targetId: "u1" });
    const select = mocks.userFind.mock.calls[0][0].select;
    expect(select).not.toHaveProperty("phone");
    expect(select).not.toHaveProperty("verificationDocUrl");
    expect(JSON.stringify(body)).not.toMatch(/phone|verificationDoc/i);
  });
});
