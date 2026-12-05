import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({ auth: vi.fn(), deny: vi.fn(), limit: vi.fn(), findMany: vi.fn() }));

vi.mock("@/lib/auth/config", () => ({ auth: mocks.auth }));
vi.mock("@/lib/admin-access", () => ({ denyUnlessAdminCan: mocks.deny }));
vi.mock("@/lib/admin-read-limit", () => ({ enforceAdminReadLimit: mocks.limit }));
vi.mock("@/lib/db", () => ({ db: { user: { findMany: mocks.findMany } } }));

import { GET } from "./route";

describe("GET /api/admin/admins", () => {
  beforeEach(() => {
    Object.values(mocks).forEach((m) => {
      m.mockReset();
    });
    mocks.auth.mockResolvedValue({ user: { id: "a1", role: "ADMIN" } });
    mocks.deny.mockResolvedValue(null);
    mocks.limit.mockResolvedValue(null);
    mocks.findMany.mockResolvedValue([
      { id: "a1", name: "Ali", email: "ali@example.test", adminRole: "SUPER_ADMIN", createdAt: new Date("2026-10-01T00:00:00Z") },
      { id: "a2", name: "Sara", email: "sara@example.test", adminRole: null, createdAt: new Date("2026-11-01T00:00:00Z") },
    ]);
  });

  it("rejects non-admins and admins without the permission", async () => {
    mocks.auth.mockResolvedValue({ user: { id: "s", role: "STUDENT" } });
    expect((await GET()).status).toBe(403);
    mocks.auth.mockResolvedValue({ user: { id: "a1", role: "ADMIN" } });
    const { NextResponse } = await import("next/server");
    mocks.deny.mockResolvedValue(NextResponse.json({ error: "no" }, { status: 403 }));
    expect((await GET()).status).toBe(403);
    expect(mocks.findMany).not.toHaveBeenCalled();
  });

  it("lists only ADMIN accounts, marks the caller, and shows a missing tier as null", async () => {
    const body = await (await GET()).json();
    expect(mocks.findMany.mock.calls[0][0].where).toEqual({ role: "ADMIN" });
    expect(body.data[0]).toMatchObject({ name: "Ali", adminRole: "SUPER_ADMIN", isYou: true });
    expect(body.data[1]).toMatchObject({ name: "Sara", adminRole: null, isYou: false });
    expect(JSON.stringify(body)).not.toMatch(/password|phone|token/i);
  });
});
