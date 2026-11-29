import { describe, expect, it } from "vitest";
import { getPublicResponseMetrics, MIN_RESPONSE_THREADS } from "./host-response-display";

const summary = (guestStartedThreadCount: number, repliedThreadCount: number, medianResponseSeconds: number | null = 120) => ({
  guestStartedThreadCount,
  repliedThreadCount,
  medianResponseSeconds,
});

describe("getPublicResponseMetrics", () => {
  it("shows nothing for a host with no summary", () => {
    expect(getPublicResponseMetrics(null)).toBeNull();
    expect(getPublicResponseMetrics(undefined)).toBeNull();
  });

  it("shows nothing until the host has enough conversations to mean something", () => {
    for (let threads = 0; threads < MIN_RESPONSE_THREADS; threads += 1) {
      expect(getPublicResponseMetrics(summary(threads, 0, null))).toBeNull();
    }
    expect(getPublicResponseMetrics(summary(MIN_RESPONSE_THREADS, 0, null))).not.toBeNull();
  });

  it("does not let a host with one reply out of one conversation read as 100%", () => {
    expect(getPublicResponseMetrics(summary(1, 1))).toBeNull();
  });

  it("rounds the share of conversations replied to", () => {
    expect(getPublicResponseMetrics(summary(3, 2))).toEqual({ responseRate: 67, medianResponseSeconds: 120 });
    expect(getPublicResponseMetrics(summary(8, 7))).toMatchObject({ responseRate: 88 });
  });

  it("keeps an honest zero once there is enough history, with no response time", () => {
    expect(getPublicResponseMetrics(summary(5, 0, null))).toEqual({
      responseRate: 0,
      medianResponseSeconds: null,
    });
  });
});
