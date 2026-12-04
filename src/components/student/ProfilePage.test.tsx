import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";

import { EmailPreferences, ProfilePageContent, parseProfile } from "./ProfilePage";
import type { StudentProfile } from "./student-data";

const profile: StudentProfile = {
  name: "Ayesha Khan",
  email: "ayesha@example.com",
  avatar: null,
  city: "Lahore",
  bio: "Final-year CS student.",
  emailVerified: true,
  phone: null,
  hasPassword: true,
  phoneVerified: false,
  verificationStatus: "NONE",
  emailNotifications: true,
  createdAt: "2026-01-15T00:00:00.000Z",
  counts: { bookings: 2, favorites: 3, reviews: 0, priceAlerts: 1 },
};

function render(overrides: Partial<StudentProfile> = {}) {
  return renderToStaticMarkup(
    <ProfilePageContent
      error={null}
      isLoading={false}
      onRetry={() => {}}
      profile={{ ...profile, ...overrides }}
    />,
  );
}

describe("parseProfile", () => {
  const payload = (data: Record<string, unknown>) => ({
    data: {
      name: "Ayesha Khan",
      avatar: null,
      city: null,
      createdAt: "2026-01-15T00:00:00.000Z",
      _count: { bookings: 1, favorites: 2, reviews: 3 },
      ...data,
    },
  });

  it("reads the fields the settings page needs", () => {
    const parsed = parseProfile(
      payload({
        email: "a@example.com",
        emailVerified: "2026-01-16T00:00:00.000Z",
        emailNotifications: false,
        verificationStatus: "APPROVED",
        bio: "  hello  ",
      }),
    );

    expect(parsed).toMatchObject({
      email: "a@example.com",
      emailVerified: true,
      emailNotifications: false,
      verificationStatus: "APPROVED",
      bio: "hello",
      counts: { bookings: 1, favorites: 2, reviews: 3, priceAlerts: 0 },
    });
  });

  it("treats missing notification settings as on and rejects malformed counts", () => {
    expect(parseProfile(payload({}))?.emailNotifications).toBe(true);
    expect(parseProfile(payload({ _count: { bookings: -1, favorites: 0, reviews: 0 } }))).toBeNull();
    expect(parseProfile({ data: null })).toBeNull();
  });

  it("keeps the student's own phone and password flag but drops other fields such as role", () => {
    const parsed = parseProfile(
      payload({ phone: "+923001234567", role: "STUDENT", hasPassword: false }),
    );

    expect(parsed).toMatchObject({ phone: "+923001234567", hasPassword: false });
    expect(parsed).not.toHaveProperty("role");
    expect(parsed).not.toHaveProperty("password");
  });

  it("assumes a password exists when the API does not say", () => {
    expect(parseProfile(payload({}))).toMatchObject({ hasPassword: true, phone: null });
  });
});

describe("ProfilePageContent", () => {
  it("renders an editable form prefilled with the saved details", () => {
    const markup = render();

    expect(markup).toContain('for="profile-name"');
    expect(markup).toContain('value="Ayesha Khan"');
    expect(markup).toContain('value="Lahore"');
    expect(markup).toContain("Final-year CS student.");
    expect(markup).toContain("Save changes");
    // Nothing to save until something changes.
    expect(markup).toMatch(/<button[^>]*disabled=""[^>]*type="submit"/);
  });

  it("explains each verification state and links to the right action", () => {
    expect(render()).toContain("Verify student status");
    expect(render({ verificationStatus: "PENDING" })).toContain("In review");
    expect(render({ verificationStatus: "REJECTED" })).toContain("Send a new document");
    const approved = render({ verificationStatus: "APPROVED" });
    expect(approved).toContain("Verified student");
    expect(approved).not.toContain('href="/profile/verification"');
  });

  it("flags an unconfirmed email", () => {
    expect(render({ emailVerified: false })).toContain("Not confirmed");
    expect(render()).toContain("Confirmed");
  });

  it("offers sign out", () => {
    expect(render()).toContain("Sign out");
  });

  it("shows a retryable error instead of a form when the profile is missing", () => {
    const markup = renderToStaticMarkup(
      <ProfilePageContent error="Could not load your profile." isLoading={false} onRetry={() => {}} profile={null} />,
    );

    expect(markup).toContain('role="alert"');
    expect(markup).toContain("Could not load your profile.");
    expect(markup).not.toContain("profile-name");
  });

  it("renders an accessible loading state", () => {
    const markup = renderToStaticMarkup(
      <ProfilePageContent error={null} isLoading onRetry={() => {}} profile={null} />,
    );

    expect(markup).toContain("Loading profile...");
    expect(markup).toContain('aria-busy="true"');
  });
});

describe("EmailPreferences", () => {
  it("renders a labelled switch that matches the account setting", () => {
    const on = renderToStaticMarkup(<EmailPreferences initial />);
    const off = renderToStaticMarkup(<EmailPreferences initial={false} />);

    expect(on).toContain('role="switch"');
    expect(on).toContain('aria-checked="true"');
    expect(on).toContain('aria-labelledby="price-alert-emails-label"');
    expect(on).toContain("Price alert emails");
    expect(off).toContain('aria-checked="false"');
    expect(on).toContain("Booking and account emails are always sent.");
  });
});
