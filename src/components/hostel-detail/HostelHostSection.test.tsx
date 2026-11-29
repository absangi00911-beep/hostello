import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";

vi.mock("next/navigation", () => ({
  useRouter: () => ({ push: vi.fn() }),
}));

import { HostelHostSection } from "./HostelHostSection";

const baseProps = {
  hostelId: "hostel-1",
  hostelName: "Canal View Hostel",
  rating: 4.8,
  reviewCount: 12,
  host: {
    name: "Amina Khan",
    avatar: null,
    bio: "I love helping students feel at home.",
    city: "Lahore",
    createdAt: new Date("2021-10-01T00:00:00.000Z"),
    responseSummary: {
      guestStartedThreadCount: 4,
      repliedThreadCount: 3,
      medianResponseSeconds: 120,
    },
  },
  isOwner: false,
  viewerRole: "STUDENT" as const,
};

describe("HostelHostSection", () => {
  it("shows public host details and persisted response metrics", () => {
    const markup = renderToStaticMarkup(
      <HostelHostSection {...baseProps} />,
    );

    expect(markup).toContain("Meet your host");
    expect(markup).toContain("Amina Khan");
    expect(markup).toContain("I love helping students feel at home.");
    expect(markup).toContain("Lahore");
    expect(markup).toContain("Oct 2021");
    expect(markup).not.toContain("October 2021");
    expect(markup).toContain("75%");
    expect(markup).toContain("2 minutes");
    expect(markup).toContain("Hostel reviews");
    expect(markup).toContain("12");
    expect(markup).toContain("Hostel rating");
    expect(markup).toContain("4.8");
    expect(markup).toContain("Host details");
    expect(markup).toContain("Message host");
    expect(markup).toContain("For your safety, keep conversations with hosts on HostelLo.");
    expect(markup).toContain("hostel-host-layout");
    expect(markup).toContain("<details");
    expect(markup).not.toContain("Born in");
    expect(markup).not.toContain("school");
    expect(markup).not.toContain("email");
    expect(markup).not.toContain("phone");
  });

  it("shows the member-since date as a short month in the same style as the other stats", () => {
    const markup = renderToStaticMarkup(
      <HostelHostSection
        {...baseProps}
        host={{ ...baseProps.host, createdAt: new Date("2026-11-15T12:00:00.000Z") }}
      />,
    );
    // "November 2026" wrapped onto two lines in the narrow stats column on
    // tablet and phone; "Nov 2026" fits beside the other 16px semibold values.
    const value = markup.match(
      /Member since<\/dt><dd class="([^"]*)">([^<]*)<\/dd>/,
    );

    expect(value?.[2]).toBe("Nov 2026");
    expect(value?.[1]).toContain("text-body");
    expect(value?.[1]).toContain("font-semibold");
  });

  it("omits response metrics when the host has no guest-started threads", () => {
    const markup = renderToStaticMarkup(
      <HostelHostSection
        {...baseProps}
        host={{
          ...baseProps.host,
          responseSummary: {
            guestStartedThreadCount: 0,
            repliedThreadCount: 0,
            medianResponseSeconds: null,
          },
        }}
      />,
    );

    expect(markup).not.toContain("Response rate");
    expect(markup).not.toContain("Response time");
  });

  it.each([1, 2])(
    "hides the response rate and time until the host has enough conversations (%i so far)",
    (guestStartedThreadCount) => {
      const markup = renderToStaticMarkup(
        <HostelHostSection
          {...baseProps}
          host={{
            ...baseProps.host,
            responseSummary: {
              guestStartedThreadCount,
              repliedThreadCount: 0,
              medianResponseSeconds: null,
            },
          }}
        />,
      );

      // One unanswered message, possibly seconds old, must not publicly label a host "0%".
      expect(markup).not.toContain("Response rate");
      expect(markup).not.toContain("Response time");
      expect(markup).not.toContain("Host response details");
    },
  );

  it("shows a zero response rate without response time when nobody has replied", () => {
    const markup = renderToStaticMarkup(
      <HostelHostSection
        {...baseProps}
        host={{
          ...baseProps.host,
          responseSummary: {
            guestStartedThreadCount: 4,
            repliedThreadCount: 0,
            medianResponseSeconds: null,
          },
        }}
      />,
    );

    // With enough conversations an honest zero is shown.
    expect(markup).toContain("Host response details");
    expect(markup).toContain("Response rate");
    expect(markup).toMatch(/Response rate<\/dt><dd[^>]*>\s*0%/);
    expect(markup).not.toContain("Response time");
  });

  it.each([
    { isOwner: true, viewerRole: "STUDENT" as const },
    { isOwner: false, viewerRole: "OWNER" as const },
    { isOwner: false, viewerRole: "ADMIN" as const },
  ])("hides the message action for owners and other signed-in roles", (viewer) => {
    const markup = renderToStaticMarkup(
      <HostelHostSection {...baseProps} {...viewer} />,
    );

    expect(markup).not.toContain("Message the host");
  });
});
