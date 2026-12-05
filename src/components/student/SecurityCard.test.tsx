import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";

import { SecurityCard, isValidPakistaniPhone, normalizePhoneInput } from "./SecurityCard";
import type { StudentProfile } from "./student-data";

vi.mock("next-auth/react", () => ({ signOut: vi.fn() }));

const profile: StudentProfile = {
  name: "Ayesha Khan",
  email: "ayesha@example.com",
  avatar: null,
  city: null,
  emailVerified: true,
  phone: null,
  phoneVerified: false,
  hasPassword: true,
  emailNotifications: true,
  createdAt: "2026-01-01T00:00:00.000Z",
  counts: { bookings: 0, favorites: 0, reviews: 0, priceAlerts: 0 },
};

describe("SecurityCard", () => {
  it("offers password, phone and deletion controls for a password account", () => {
    const markup = renderToStaticMarkup(
      <SecurityCard onPhoneVerified={() => {}} profile={profile} />,
    );

    expect(markup).toContain(">Security<");
    expect(markup).toContain(">Change password<");
    expect(markup).toContain(">Add number<");
    expect(markup).toContain(">Sign out everywhere<");
    expect(markup).toContain(">Delete account…<");
    // Forms stay closed until asked for.
    expect(markup).not.toContain('type="password"');
    expect(markup).not.toContain("Type DELETE");
  });

  it("explains that email-code accounts have no password", () => {
    const markup = renderToStaticMarkup(
      <SecurityCard onPhoneVerified={() => {}} profile={{ ...profile, hasPassword: false }} />,
    );

    expect(markup).not.toContain(">Change password<");
    expect(markup).toContain("no password to change");
  });

  it("shows the verification state of an existing number", () => {
    const verified = renderToStaticMarkup(
      <SecurityCard
        onPhoneVerified={() => {}}
        profile={{ ...profile, phone: "03001234567", phoneVerified: true }}
      />,
    );
    const unverified = renderToStaticMarkup(
      <SecurityCard
        onPhoneVerified={() => {}}
        profile={{ ...profile, phone: "03001234567", phoneVerified: false }}
      />,
    );

    expect(verified).toContain("Verified");
    expect(verified).toContain(">Change number<");
    expect(unverified).toContain("Not verified");
  });
});

describe("phone helpers", () => {
  it("strips spaces and dashes before validating", () => {
    expect(normalizePhoneInput("0300 123-4567")).toBe("03001234567");
    expect(isValidPakistaniPhone("03001234567")).toBe(true);
    expect(isValidPakistaniPhone("+923001234567")).toBe(true);
    expect(isValidPakistaniPhone("0300123456")).toBe(false);
    expect(isValidPakistaniPhone("+1 555 0100")).toBe(false);
  });
});
