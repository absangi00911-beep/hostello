import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  auth: vi.fn(),
  invalidate: vi.fn(),
  update: vi.fn(),
  rateLimit: vi.fn(),
}));

vi.mock("@/lib/auth/config", () => ({
  auth: mocks.auth,
  invalidateLocalSessionCache: mocks.invalidate,
}));
vi.mock("@/lib/db", () => ({ db: { user: { update: mocks.update } } }));
vi.mock("@/lib/rate-limit", () => ({ rateLimit: mocks.rateLimit }));

import { POST } from "@/app/api/profile/sign-out-everywhere/route";

describe("POST /api/profile/sign-out-everywhere", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mocks.auth.mockResolvedValue({ user: { id: "student-1", role: "STUDENT" } });
    mocks.rateLimit.mockResolvedValue({ ok: true, remaining: 4, resetAt: Date.now() + 60_000 });
    mocks.update.mockResolvedValue({ id: "student-1" });
  });

  it("requires a signed-in user", async () => {
    mocks.auth.mockResolvedValueOnce(null);

    expect((await POST()).status).toBe(401);
    expect(mocks.update).not.toHaveBeenCalled();
  });

  it("bumps the token version and clears the local session cache", async () => {
    const response = await POST();

    expect(response.status).toBe(200);
    expect(mocks.update).toHaveBeenCalledWith({
      where: { id: "student-1" },
      data: { tokenVersion: { increment: 1 } },
    });
    expect(mocks.invalidate).toHaveBeenCalledWith("student-1");
  });

  it("is rate limited", async () => {
    mocks.rateLimit.mockResolvedValueOnce({ ok: false, remaining: 0, resetAt: Date.now() + 5_000 });
    const response = await POST();

    expect(response.status).toBe(429);
    expect(mocks.update).not.toHaveBeenCalled();
  });
});
