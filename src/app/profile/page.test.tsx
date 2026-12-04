import { renderToStaticMarkup } from "react-dom/server";
import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({ auth: vi.fn() }));

vi.mock("@/lib/auth/config", () => ({ auth: mocks.auth }));
vi.mock("next/navigation", () => ({
  useRouter: () => ({ refresh: vi.fn() }),
  notFound: () => {
    throw new Error("NEXT_NOT_FOUND");
  },
  redirect: (destination: string) => {
    throw new Error(`NEXT_REDIRECT:${destination}`);
  },
}));

import ProfileRoute from "./page";

describe("ProfileRoute", () => {
  beforeEach(() => {
    mocks.auth.mockReset();
  });

  it("redirects anonymous users to login with a safe profile callback", async () => {
    mocks.auth.mockResolvedValue(null);

    await expect(ProfileRoute()).rejects.toThrow(
      "NEXT_REDIRECT:/login?callbackUrl=%2Fprofile",
    );
  });

  it("redirects owner users to the owner dashboard", async () => {
    mocks.auth.mockResolvedValue({ user: { id: "owner-1", role: "OWNER" } });

    await expect(ProfileRoute()).rejects.toThrow("NEXT_REDIRECT:/owner");
  });

  it("redirects admin users to the admin console", async () => {
    mocks.auth.mockResolvedValue({ user: { id: "admin-1", role: "ADMIN" } });

    await expect(ProfileRoute()).rejects.toThrow("NEXT_REDIRECT:/admin");
  });

  it("renders the student profile page", async () => {
    mocks.auth.mockResolvedValue({ user: { id: "student-1", role: "STUDENT" } });

    const markup = renderToStaticMarkup(await ProfileRoute());

    expect(markup).toContain("Loading profile...");
    expect(markup).toContain("<h1");
    expect(markup).toContain(">Settings</h1>");
    // Desktop/tablet rail, phone tab bar and the header's account menu.
    expect(markup).toContain('aria-label="Account sections"');
    expect(markup).toContain('aria-label="Student navigation"');
    expect(markup).toContain('aria-label="Account menu for Account"');
    expect(markup.match(/id="main-content"/g)).toHaveLength(1);
    expect(markup).toMatch(/<a[^>]*aria-current="page"[^>]*href="\/profile"/);
  });
});
