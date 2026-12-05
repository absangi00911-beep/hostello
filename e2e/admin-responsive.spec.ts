import { randomBytes } from "node:crypto";
import { expect, test } from "@playwright/test";
import { encode } from "next-auth/jwt";
import { Pool } from "pg";
import { ADMIN_WORKSPACE_NAVIGATION } from "../src/components/admin/adminNavigation";

/**
 * Every admin screen must fit and navigate correctly on a phone, a tablet and a
 * desktop. The config runs this file in three projects (see playwright.config.ts):
 *   admin-phone   Pixel 7      412px: bottom tab bar, no sidebar
 *   admin-tablet  iPad Mini    768px: icon rail
 *   chromium      Desktop      1280px: full sidebar
 *
 * It only reads pages, so it sends no email and touches no payment provider. It
 * still refuses to run unless the database is a disposable loopback _test one,
 * because it inserts one admin user.
 */
const suffix = randomBytes(12).toString("hex");
const adminId = `c${suffix}`;
const adminEmail = `e2e-admin-responsive-${suffix}@example.test`;
const hasPrerequisites = Boolean(process.env.AUTH_SECRET && process.env.DATABASE_URL);

// Titles must be stable across workers, so the user-detail route is a label plus a path built at run time.
const ROUTES: { label: string; path: () => string }[] = [
  "/admin",
  "/admin/users",
  "/admin/listings",
  "/admin/bookings",
  "/admin/verifications",
  "/admin/roommate-reports",
  "/admin/reviews",
  "/admin/payouts",
  "/admin/refunds",
  "/admin/payment-events",
  "/admin/search-sync",
  "/admin/audit-log",
]
  .map((route) => ({ label: route, path: () => route }))
  .concat({ label: "/admin/users/[id]", path: () => `/admin/users/${adminId}` });

// Tailwind's md breakpoint: below it the layout is the phone layout.
const MD = 768;

function isLoopback(hostname: string) {
  return ["localhost", "127.0.0.1", "::1", "[::1]"].includes(hostname);
}

function assertDisposableDatabase(databaseUrl: string) {
  const parsed = new URL(databaseUrl);
  const name = decodeURIComponent(parsed.pathname.slice(1));
  if (!isLoopback(parsed.hostname) || !name.endsWith("_test")) {
    throw new Error("Admin responsive E2E requires a loopback Postgres database with a _test name.");
  }
}

test.skip(
  !hasPrerequisites,
  "Set AUTH_SECRET and a disposable loopback DATABASE_URL ending in _test to run the admin responsive checks.",
);

let pool: Pool | undefined;

test.beforeAll(async () => {
  const databaseUrl = process.env.DATABASE_URL as string;
  assertDisposableDatabase(databaseUrl);
  pool = new Pool({ connectionString: databaseUrl });
  await pool.query(
    `INSERT INTO users (id, email, name, role, "adminRole", "tokenVersion", "updatedAt")
     VALUES ($1, $2, 'E2E Responsive Admin', 'ADMIN', 'SUPER_ADMIN', 0, now())`,
    [adminId, adminEmail],
  );
});

test.afterAll(async () => {
  if (!pool) return;
  try {
    await pool.query(`DELETE FROM users WHERE id = $1`, [adminId]);
  } finally {
    await pool.end();
  }
});

test.beforeEach(async ({ context, baseURL }) => {
  const appUrl = new URL(baseURL as string);
  if (!isLoopback(appUrl.hostname)) {
    throw new Error("Admin responsive E2E will only open a loopback application URL.");
  }
  const cookieName =
    appUrl.protocol === "https:" ? "__Secure-authjs.session-token" : "authjs.session-token";
  const value = await encode({
    token: {
      sub: adminId,
      id: adminId,
      role: "ADMIN",
      tokenVersion: 0,
      emailVerified: null,
      email: adminEmail,
      name: "E2E Responsive Admin",
    },
    secret: process.env.AUTH_SECRET as string,
    salt: cookieName,
  });
  await context.addCookies([{ name: cookieName, value, url: baseURL as string }]);
});

for (const route of ROUTES) {
  test(`${route.label} fits the viewport and shows the right navigation`, async ({ page }) => {
    await page.goto(route.path());
    await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
    // Let the page's own requests settle so loading, error and loaded states are all measured.
    await page.waitForLoadState("networkidle").catch(() => undefined);

    const width = page.viewportSize()?.width ?? 0;
    const sidebar = page.getByRole("navigation", { name: "Workspace navigation" });
    const tabs = page.getByRole("navigation", { name: "Workspace tabs" });

    if (width < MD) {
      await expect(tabs).toBeVisible();
      await expect(sidebar).toBeHidden();
      // Thumb-sized targets on the tab bar.
      for (const link of await tabs.getByRole("link").all()) {
        const box = await link.boundingBox();
        expect(box?.height ?? 0).toBeGreaterThanOrEqual(44);
      }
    } else {
      await expect(sidebar).toBeVisible();
      await expect(tabs).toBeHidden();
      await expect(sidebar.locator('[aria-current="page"]')).toHaveCount(1);
    }

    // The page itself must never scroll sideways; wide tables scroll inside their own box.
    const overflow = await page.evaluate(
      () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
    );
    expect(overflow, "page scrolls horizontally").toBeLessThanOrEqual(1);
  });
}

test("the phone More sheet lists every admin section", async ({ page }) => {
  const width = page.viewportSize()?.width ?? 0;
  test.skip(width >= MD, "The More sheet only exists on the phone layout.");

  await page.goto("/admin");
  await page.getByRole("button", { name: "More" }).click();
  const sheet = page.getByRole("dialog", { name: "All admin sections" });
  await expect(sheet).toBeVisible();
  for (const item of ADMIN_WORKSPACE_NAVIGATION) {
    await expect(sheet.getByRole("link", { name: item.label })).toBeVisible();
  }
});
