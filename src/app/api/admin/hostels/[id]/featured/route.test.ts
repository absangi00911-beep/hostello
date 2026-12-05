import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  auth: vi.fn(),
  rateLimit: vi.fn(),
  findUnique: vi.fn(),
  count: vi.fn(),
  update: vi.fn(),
  audit: vi.fn(),
  index: vi.fn(),
}));

vi.mock("@/lib/admin-access", () => ({ denyUnlessAdminCan: vi.fn(async () => null) }));
vi.mock("@/lib/auth/config", () => ({ auth: mocks.auth }));
vi.mock("@/lib/rate-limit", () => ({ rateLimit: mocks.rateLimit }));
vi.mock("@/lib/background", () => ({ runAfterResponse: (_n: string, fn: () => unknown) => fn() }));
vi.mock("@/lib/admin-audit", () => ({ recordAdminAudit: mocks.audit }));
vi.mock("@/lib/typesense-sync", () => ({ indexSingleHostel: mocks.index }));
vi.mock("@/lib/db", () => ({
  db: { hostel: { findUnique: mocks.findUnique, count: mocks.count, update: mocks.update } },
}));

import { MAX_FEATURED_LISTINGS } from "@/lib/featured-listings";
import { POST } from "./route";

const call = (body: unknown, id = "h1") =>
  POST(
    new Request("http://localhost/x", { method: "POST", body: JSON.stringify(body) }) as never,
    { params: Promise.resolve({ id }) },
  );

describe("POST /api/admin/hostels/:id/featured", () => {
  beforeEach(() => {
    Object.values(mocks).forEach((m) => {
      m.mockReset();
    });
    mocks.auth.mockResolvedValue({ user: { id: "a1", role: "ADMIN" } });
    mocks.rateLimit.mockResolvedValue({ ok: true, resetAt: Date.now() });
    mocks.findUnique.mockResolvedValue({ id: "h1", status: "ACTIVE", featured: false });
    mocks.count.mockResolvedValue(3);
    mocks.update.mockResolvedValue({});
  });

  it("rejects non-admins and bad bodies", async () => {
    mocks.auth.mockResolvedValue({ user: { id: "o1", role: "OWNER" } });
    expect((await call({ featured: true })).status).toBe(403);
    mocks.auth.mockResolvedValue({ user: { id: "a1", role: "ADMIN" } });
    expect((await call({ featured: "yes" })).status).toBe(400);
    expect(mocks.update).not.toHaveBeenCalled();
  });

  it("features a live listing, audits it and refreshes search", async () => {
    expect((await call({ featured: true })).status).toBe(200);
    expect(mocks.update).toHaveBeenCalledWith({ where: { id: "h1" }, data: { featured: true } });
    expect(mocks.audit).toHaveBeenCalledWith(expect.objectContaining({ action: "listing.feature", targetId: "h1" }));
    expect(mocks.index).toHaveBeenCalledWith("h1");
  });

  it("will not feature a listing that is not live", async () => {
    mocks.findUnique.mockResolvedValue({ id: "h1", status: "SUSPENDED", featured: false });
    expect((await call({ featured: true })).status).toBe(409);
    expect(mocks.update).not.toHaveBeenCalled();
  });

  it("stops at the featured cap but always allows removal", async () => {
    mocks.count.mockResolvedValue(MAX_FEATURED_LISTINGS);
    expect((await call({ featured: true })).status).toBe(409);
    mocks.findUnique.mockResolvedValue({ id: "h1", status: "ACTIVE", featured: true });
    expect((await call({ featured: false })).status).toBe(200);
    expect(mocks.audit).toHaveBeenLastCalledWith(expect.objectContaining({ action: "listing.unfeature" }));
  });

  it("refuses no-op changes", async () => {
    mocks.findUnique.mockResolvedValue({ id: "h1", status: "ACTIVE", featured: true });
    expect((await call({ featured: true })).status).toBe(409);
  });
});
