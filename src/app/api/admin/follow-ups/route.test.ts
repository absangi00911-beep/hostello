import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  auth: vi.fn(),
  limit: vi.fn(),
  jobs: vi.fn(),
  emails: vi.fn(),
  late: vi.fn(),
  jobCount: vi.fn(),
  emailCount: vi.fn(),
  users: vi.fn(),
}));

vi.mock("@/lib/admin-access", () => ({ denyUnlessAdminCan: vi.fn(async () => null) }));
vi.mock("@/lib/auth/config", () => ({ auth: mocks.auth }));
vi.mock("@/lib/admin-read-limit", () => ({ enforceAdminReadLimit: mocks.limit }));
vi.mock("@/lib/db", () => ({
  db: {
    accountDeletionJob: { findMany: mocks.jobs, count: mocks.jobCount },
    paymentEmailOutbox: { findMany: mocks.emails, count: mocks.emailCount },
    latePaymentResolution: { findMany: mocks.late },
    user: { findMany: mocks.users },
  },
}));

import { GET } from "./route";

describe("GET /api/admin/follow-ups", () => {
  beforeEach(() => {
    Object.values(mocks).forEach((m) => {
      m.mockReset();
    });
    mocks.auth.mockResolvedValue({ user: { id: "a1", role: "ADMIN" } });
    mocks.limit.mockResolvedValue(null);
    mocks.jobCount.mockResolvedValue(1);
    mocks.emailCount.mockResolvedValue(1);
    mocks.jobs.mockResolvedValue([
      { id: "j1", userId: "u1", lastErrorCode: "unpaid_payout", attemptCount: 2, createdAt: new Date("2026-12-01T00:00:00Z") },
    ]);
    mocks.users.mockResolvedValue([{ id: "u1", name: "Sana", role: "OWNER" }]);
    mocks.emails.mockResolvedValue([
      { id: "e1", template: "BOOKING_REQUEST_EMAIL_TO_OWNER", attemptCount: 8, lastErrorCode: "RETRY_LIMIT", updatedAt: new Date("2026-12-02T00:00:00Z"), booking: { hostel: { name: "Green" } } },
    ]);
    mocks.late.mockResolvedValue([
      { id: "l1", reason: "ABANDONED_CHECKOUT", outcome: "REINSTATED", amount: 9000, currency: "PKR", recordedAt: new Date("2026-12-03T00:00:00Z"), booking: { hostel: { name: "Blue" } } },
    ]);
  });

  it("rejects non-admins", async () => {
    mocks.auth.mockResolvedValue({ user: { id: "s", role: "STUDENT" } });
    expect((await GET()).status).toBe(403);
  });

  it("returns blocked deletions, dead emails and late payments without any email address", async () => {
    const body = await (await GET()).json();
    expect(body.data.blockedDeletions.items[0]).toMatchObject({ name: "Sana", reason: "unpaid_payout" });
    expect(body.data.deadEmails.items[0]).toMatchObject({ hostelName: "Green", errorCode: "RETRY_LIMIT" });
    expect(body.data.latePayments[0]).toMatchObject({ outcome: "REINSTATED", amount: 9000 });
    expect(JSON.stringify(body)).not.toMatch(/@|recipient|email"/i);
    expect(mocks.jobs.mock.calls[0][0].where).toEqual({ status: "BLOCKED" });
    expect(mocks.emails.mock.calls[0][0].where).toEqual({ status: "DEAD" });
  });

  it("shows a deleted account's job without a name", async () => {
    mocks.jobs.mockResolvedValue([
      { id: "j2", userId: null, lastErrorCode: null, attemptCount: 1, createdAt: new Date() },
    ]);
    const body = await (await GET()).json();
    expect(body.data.blockedDeletions.items[0].name).toBeNull();
    expect(mocks.users).not.toHaveBeenCalled();
  });
});
