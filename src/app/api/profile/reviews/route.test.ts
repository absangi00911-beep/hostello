import { beforeEach, describe, expect, it, vi } from "vitest";
import { NextRequest } from "next/server";

const mocks = vi.hoisted(() => ({
  auth: vi.fn(),
  findMany: vi.fn(),
  count: vi.fn(),
  rateLimit: vi.fn(),
}));

vi.mock("@/lib/auth/config", () => ({ auth: mocks.auth }));
vi.mock("@/lib/db", () => ({ db: { review: { findMany: mocks.findMany, count: mocks.count } } }));
vi.mock("@/lib/rate-limit", () => ({ rateLimit: mocks.rateLimit }));

import { GET } from "@/app/api/profile/reviews/route";

const request = (query = "") => new NextRequest(`https://hostello.pk/api/profile/reviews${query}`);

describe("GET /api/profile/reviews", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mocks.auth.mockResolvedValue({ user: { id: "student-1", role: "STUDENT" } });
    mocks.rateLimit.mockResolvedValue({ ok: true, remaining: 29, resetAt: Date.now() + 60_000 });
    mocks.findMany.mockResolvedValue([{ id: "review-1" }]);
    mocks.count.mockResolvedValue(1);
  });

  it("requires a signed-in student", async () => {
    mocks.auth.mockResolvedValueOnce(null);
    expect((await GET(request())).status).toBe(401);

    mocks.auth.mockResolvedValueOnce({ user: { id: "owner-1", role: "OWNER" } });
    expect((await GET(request())).status).toBe(403);
    expect(mocks.findMany).not.toHaveBeenCalled();
  });

  it("returns only the caller's reviews with paging info", async () => {
    const response = await GET(request("?page=1&limit=20"));
    const body = await response.json();

    expect(response.status).toBe(200);
    expect(mocks.findMany).toHaveBeenCalledWith(
      expect.objectContaining({ where: { userId: "student-1" }, take: 20, skip: 0 }),
    );
    expect(body).toMatchObject({ data: [{ id: "review-1" }], total: 1, hasMore: false });
  });

  it("reports rate limiting", async () => {
    mocks.rateLimit.mockResolvedValueOnce({ ok: false, remaining: 0, resetAt: Date.now() + 5_000 });
    const response = await GET(request());

    expect(response.status).toBe(429);
    expect(response.headers.get("Retry-After")).toBeTruthy();
  });
});
