import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  auth: vi.fn(),
  limit: vi.fn(),
  findMany: vi.fn(),
  count: vi.fn(),
}));

vi.mock("@/lib/admin-access", () => ({ denyUnlessAdminCan: vi.fn(async () => null) }));
vi.mock("@/lib/auth/config", () => ({ auth: mocks.auth }));
vi.mock("@/lib/admin-read-limit", () => ({ enforceAdminReadLimit: mocks.limit }));
vi.mock("@/lib/db", () => ({ db: { review: { findMany: mocks.findMany, count: mocks.count } } }));

import { GET } from "./route";

const get = (qs = "") => GET({ nextUrl: new URL(`http://localhost/api/admin/reviews${qs}`) } as never);

describe("GET /api/admin/reviews", () => {
  beforeEach(() => {
    Object.values(mocks).forEach((m) => {
      m.mockReset();
    });
    mocks.auth.mockResolvedValue({ user: { id: "a1", role: "ADMIN" } });
    mocks.limit.mockResolvedValue(null);
    mocks.count.mockResolvedValue(1);
    mocks.findMany.mockResolvedValue([
      {
        id: "r1", rating: 2, title: null, comment: "Bad", ownerReply: null, verified: false,
        createdAt: new Date("2026-12-01T00:00:00Z"),
        hostel: { name: "Green", slug: "green", city: "Lahore" },
        user: { name: "Ayesha" },
      },
    ]);
  });

  it("rejects non-admins", async () => {
    mocks.auth.mockResolvedValue({ user: { id: "s", role: "STUDENT" } });
    expect((await get()).status).toBe(403);
  });

  it("returns the words and names but never an email", async () => {
    const body = await (await get()).json();
    expect(body.data[0]).toMatchObject({ authorName: "Ayesha", hostelName: "Green", comment: "Bad" });
    expect(JSON.stringify(body)).not.toContain("email");
    const select = mocks.findMany.mock.calls[0][0].select;
    expect(select.user).toEqual({ select: { name: true } });
  });

  it("filters low ratings and searches text, hostel and author", async () => {
    await get("?filter=low&search=dirty");
    const where = mocks.findMany.mock.calls[0][0].where;
    expect(where.rating).toEqual({ lte: 2 });
    expect(where.OR).toHaveLength(4);
  });

  it("rejects unknown filters", async () => {
    expect((await get("?filter=weird")).status).toBe(400);
  });
});
