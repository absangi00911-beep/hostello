import { renderToStaticMarkup } from "react-dom/server";
import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({ auth: vi.fn(), access: vi.fn() }));

vi.mock("@/lib/auth/config", () => ({ auth: mocks.auth }));
vi.mock("@/lib/admin-access", () => ({ getAdminPageAccess: mocks.access }));
vi.mock("next/navigation", () => ({
  useRouter: () => ({ refresh: vi.fn() }),
  redirect: (destination: string) => {
    throw new Error(`NEXT_REDIRECT:${destination}`);
  },
  notFound: () => {
    throw new Error("NEXT_NOT_FOUND");
  },
}));

import { allowedAdminHrefs } from "@/lib/admin-permissions";
import AdminAuditRoute from "./audit-log/page";
import AdminOverviewRoute from "./page";
import AdminPayoutsRoute from "./payouts/page";
import AdminUsersRoute from "./users/page";
import AdminVerificationsRoute from "./verifications/page";

const asTier = (adminRole: "MODERATOR" | "FINANCE" | "SUPER_ADMIN" | null) => {
  mocks.auth.mockResolvedValue({ user: { id: "a1", role: "ADMIN", name: "Admin" } });
  mocks.access.mockResolvedValue({ adminRole, allowedHrefs: allowedAdminHrefs(adminRole) });
};

describe("admin pages by permission tier", () => {
  beforeEach(() => {
    mocks.auth.mockReset();
    mocks.access.mockReset();
  });

  it("lets Finance open payouts but shows a clear message on users, verification and the audit log", async () => {
    asTier("FINANCE");
    expect(renderToStaticMarkup(await AdminPayoutsRoute())).toContain("Loading payouts...");
    for (const route of [AdminUsersRoute, AdminVerificationsRoute, AdminAuditRoute]) {
      const markup = renderToStaticMarkup(await route());
      expect(markup).toContain("Not available for your role");
    }
  });

  it("hides the sections a Finance admin cannot use from the navigation", async () => {
    asTier("FINANCE");
    const markup = renderToStaticMarkup(await AdminPayoutsRoute());
    expect(markup).toContain('href="/admin/payouts"');
    expect(markup).toContain('href="/admin/refunds"');
    for (const hidden of ["/admin/users", "/admin/listings", "/admin/verifications", "/admin/audit-log", "/admin/admins"]) {
      expect(markup, hidden).not.toContain(`href="${hidden}"`);
    }
  });

  it("lets a Moderator review verifications but not open payouts or users", async () => {
    asTier("MODERATOR");
    expect(renderToStaticMarkup(await AdminVerificationsRoute())).not.toContain("Not available for your role");
    expect(renderToStaticMarkup(await AdminPayoutsRoute())).toContain("Not available for your role");
    expect(renderToStaticMarkup(await AdminUsersRoute())).toContain("Not available for your role");
  });

  it("gives a Super admin the whole menu, including the audit log", async () => {
    asTier("SUPER_ADMIN");
    const markup = renderToStaticMarkup(await AdminAuditRoute());
    expect(markup).not.toContain("Not available for your role");
    for (const href of ["/admin/users", "/admin/payouts", "/admin/verifications", "/admin/audit-log"]) {
      expect(markup, href).toContain(`href="${href}"`);
    }
  });

  it("tells an admin with no tier that nothing is assigned yet, and shows no sections", async () => {
    asTier(null);
    const markup = renderToStaticMarkup(await AdminOverviewRoute());
    expect(markup).toContain("No admin role assigned");
    expect(markup).not.toContain('href="/admin/payouts"');
  });

  it("still hides every admin page from non-admins", async () => {
    mocks.auth.mockResolvedValue({ user: { id: "s1", role: "STUDENT" } });
    await expect(AdminUsersRoute()).rejects.toThrow("NEXT_NOT_FOUND");
    expect(mocks.access).not.toHaveBeenCalled();
  });
});
