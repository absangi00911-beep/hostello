import { renderToStaticMarkup } from "react-dom/server";
import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({ auth: vi.fn() }));

vi.mock("@/lib/admin-access", async () => {
  const { allowedAdminHrefs } = await import("@/lib/admin-permissions");
  return {
    getAdminPageAccess: vi.fn(async () => ({
      adminRole: "SUPER_ADMIN",
      allowedHrefs: allowedAdminHrefs("SUPER_ADMIN"),
    })),
  };
});
vi.mock("@/lib/auth/config", () => ({ auth: mocks.auth }));
vi.mock("next/navigation", () => ({
  useRouter: () => ({ refresh: vi.fn() }),
  redirect: (destination: string) => {
    throw new Error(`NEXT_REDIRECT:${destination}`);
  },
  notFound: () => {
    throw new Error("NEXT_NOT_FOUND");
  },
}));

import AdminRoommateReportsRoute from "./page";

describe("AdminRoommateReportsRoute", () => {
  beforeEach(() => mocks.auth.mockReset());

  it("redirects anonymous users to login with a return path", async () => {
    mocks.auth.mockResolvedValue(null);
    await expect(AdminRoommateReportsRoute()).rejects.toThrow(
      "NEXT_REDIRECT:/login?callbackUrl=%2Fadmin%2Froommate-reports",
    );
  });

  it.each(["STUDENT", "OWNER"])("hides the page from %s accounts", async (role) => {
    mocks.auth.mockResolvedValue({ user: { id: "u1", role } });
    await expect(AdminRoommateReportsRoute()).rejects.toThrow("NEXT_NOT_FOUND");
  });

  it("renders the page for admins", async () => {
    mocks.auth.mockResolvedValue({ user: { id: "a1", role: "ADMIN", name: "Admin" } });
    const markup = renderToStaticMarkup(await AdminRoommateReportsRoute());
    expect(markup).toContain('aria-label="Workspace navigation"');
    expect(markup).toContain("Roommate reports");
    expect(markup).toContain("Loading reported posts...");
  });
});
