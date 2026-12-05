import { beforeEach, describe, expect, it, vi } from "vitest";

const findUnique = vi.hoisted(() => vi.fn());
vi.mock("@/lib/db", () => ({ db: { user: { findUnique } } }));

import { denyUnlessAdminCan, getAdminPageAccess, getAdminRole } from "./admin-access";

const session = { user: { id: "a1" } };

describe("admin access guard", () => {
  beforeEach(() => {
    findUnique.mockReset();
  });

  it("reads the tier from the database for the signed-in admin", async () => {
    findUnique.mockResolvedValue({ adminRole: "FINANCE" });
    await expect(getAdminRole("a1")).resolves.toBe("FINANCE");
    expect(findUnique).toHaveBeenCalledWith({ where: { id: "a1" }, select: { adminRole: true } });
  });

  it("allows an action the tier includes", async () => {
    findUnique.mockResolvedValue({ adminRole: "FINANCE" });
    await expect(denyUnlessAdminCan(session, "payouts.manage")).resolves.toBeNull();
  });

  it("answers 403 for an action the tier lacks", async () => {
    findUnique.mockResolvedValue({ adminRole: "MODERATOR" });
    const response = await denyUnlessAdminCan(session, "payouts.manage");
    expect(response?.status).toBe(403);
    expect((await response?.json())?.error).toMatch(/does not allow/);
  });

  it("denies an admin with no tier, an unknown tier, or a missing row", async () => {
    for (const row of [{ adminRole: null }, { adminRole: "ROOT" }, null]) {
      findUnique.mockResolvedValue(row);
      expect((await denyUnlessAdminCan(session, "overview.view"))?.status).toBe(403);
    }
  });

  it("denies, rather than allows, when the tier cannot be read", async () => {
    findUnique.mockRejectedValue(new Error("db down"));
    const spy = vi.spyOn(console, "error").mockImplementation(() => undefined);
    expect((await denyUnlessAdminCan(session, "overview.view"))?.status).toBe(500);
    spy.mockRestore();
  });

  it("applies a demotion on the very next check", async () => {
    findUnique.mockResolvedValueOnce({ adminRole: "SUPER_ADMIN" });
    await expect(denyUnlessAdminCan(session, "users.manage")).resolves.toBeNull();
    findUnique.mockResolvedValueOnce({ adminRole: "MODERATOR" });
    expect((await denyUnlessAdminCan(session, "users.manage"))?.status).toBe(403);
  });

  it("gives pages the tier and the screens it may open", async () => {
    findUnique.mockResolvedValue({ adminRole: "MODERATOR" });
    const access = await getAdminPageAccess("a1");
    expect(access.adminRole).toBe("MODERATOR");
    expect(access.allowedHrefs).toContain("/admin/listings");
    expect(access.allowedHrefs).not.toContain("/admin/payouts");
  });
});
