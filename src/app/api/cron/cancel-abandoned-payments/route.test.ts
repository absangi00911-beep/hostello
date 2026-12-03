import { beforeEach, describe, expect, it, vi } from "vitest";
import { NextRequest } from "next/server";

vi.mock("@/lib/db", () => ({
  db: {
    booking: { findMany: vi.fn() },
    $transaction: vi.fn(),
  },
}));

vi.mock("@/lib/verify-upstash", () => ({
  verifyUpstashRequest: vi.fn(),
}));
vi.mock("@/lib/availability-alerts", () => ({
  reevaluateAvailabilityAlertsForHostel: vi.fn().mockResolvedValue(0),
}));

vi.mock("@/lib/cron-utils", () => ({
  runCronJob: vi.fn(async (_name: string, handler: () => Promise<unknown>) => {
    return Response.json(await handler());
  }),
}));

import { POST } from "@/app/api/cron/cancel-abandoned-payments/route";
import { db } from "@/lib/db";
import { verifyUpstashRequest } from "@/lib/verify-upstash";

const tx = {
  $queryRaw: vi.fn().mockResolvedValue([]),
  booking: { updateMany: vi.fn() },
  seatHold: { deleteMany: vi.fn() },
};

function request() {
  return new NextRequest("https://hostello.test/api/cron/cancel-abandoned-payments", {
    method: "POST",
  });
}

describe("POST /api/cron/cancel-abandoned-payments", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.mocked(verifyUpstashRequest).mockResolvedValue(true);
    vi.mocked(db.booking.findMany).mockResolvedValue([]);
    tx.booking.updateMany.mockReset().mockResolvedValue({ count: 1 });
    tx.seatHold.deleteMany.mockReset().mockResolvedValue({ count: 1 });
    vi.mocked(db.$transaction).mockImplementation(((callback: (client: typeof db) => Promise<unknown>) => {
      return callback(tx as unknown as typeof db);
    }) as typeof db.$transaction);
  });

  it("requires the signed cron request before reading bookings", async () => {
    vi.mocked(verifyUpstashRequest).mockRejectedValueOnce(new Error("bad signature"));

    const response = await POST(request());

    expect(response.status).toBe(401);
    expect(db.booking.findMany).not.toHaveBeenCalled();
  });

  it("rechecks payment state before cancelling and releases holds only after the transition", async () => {
    vi.mocked(db.booking.findMany).mockResolvedValue([
      { id: "booking-paid", hostelId: "hostel-1" },
      { id: "booking-abandoned", hostelId: "hostel-1" },
    ] as Awaited<ReturnType<typeof db.booking.findMany>>);
    tx.booking.updateMany
      .mockResolvedValueOnce({ count: 0 })
      .mockResolvedValueOnce({ count: 1 });

    const response = await POST(request());
    const body = await response.json();

    expect(response.status).toBe(200);
    expect(body).toMatchObject({ count: 1, holdsReleased: 1 });
    expect(tx.booking.updateMany).toHaveBeenNthCalledWith(1, expect.objectContaining({
      where: expect.objectContaining({
        id: "booking-paid",
        status: "PENDING",
      }),
      data: { status: "CANCELLED", paymentStatus: "FAILED" },
    }));
    expect(tx.seatHold.deleteMany).toHaveBeenCalledOnce();
    expect(tx.seatHold.deleteMany).toHaveBeenCalledWith({
      where: { bookingId: "booking-abandoned" },
    });
    expect(db.booking.findMany).toHaveBeenCalledWith(expect.objectContaining({ take: 100 }));
  });

  it("also selects failed-payment bookings, once the window has passed since they failed, so their seat is released", async () => {
    vi.mocked(db.booking.findMany).mockResolvedValue([
      { id: "booking-failed", hostelId: "hostel-1" },
    ] as Awaited<ReturnType<typeof db.booking.findMany>>);

    const response = await POST(request());
    const body = await response.json();

    expect(body).toMatchObject({ count: 1, holdsReleased: 1 });
    // Old enough since creation, and (for a payment that failed, including one
    // retried back to PENDING) old enough since the failure.
    const expectedWhere = expect.objectContaining({
      status: "PENDING",
      paymentStatus: { in: ["PENDING", "FAILED"] },
      createdAt: { lt: expect.any(Date) },
      OR: [{ paymentFailedAt: null }, { paymentFailedAt: { lt: expect.any(Date) } }],
    });
    expect(db.booking.findMany).toHaveBeenCalledWith(expect.objectContaining({ where: expectedWhere }));
    expect(tx.booking.updateMany).toHaveBeenCalledWith(expect.objectContaining({ where: expectedWhere }));
    expect(tx.seatHold.deleteMany).toHaveBeenCalledWith({ where: { bookingId: "booking-failed" } });
  });
});
