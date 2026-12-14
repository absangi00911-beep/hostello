import { renderToStaticMarkup } from "react-dom/server";
import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({ auth: vi.fn(), getCityLinks: vi.fn(), loadInitialHomeHostels: vi.fn() }));

vi.mock("next/navigation", () => ({
  redirect: (url: string) => {
    throw new Error(`REDIRECT:${url}`);
  },
}));
vi.mock("@/lib/auth/config", () => ({ auth: mocks.auth }));
vi.mock("@/lib/city-links", () => ({ getCityLinks: mocks.getCityLinks }));
vi.mock("./load-initial-home-hostels", () => ({ loadInitialHomeHostels: mocks.loadInitialHomeHostels }));
vi.mock("@/components/home/ProductHome", () => ({
  default: ({
    accountUser,
    cityLinks,
    cityPages,
    initialCategory,
    initialHostels,
  }: {
    accountUser:
      | {
          name?: string | null;
          email?: string | null;
        role?: "STUDENT" | "OWNER" | "ADMIN";
        }
      | null;
    cityLinks?: React.ReactNode;
    cityPages?: { href: string; hostelCount: number }[];
    initialCategory?: string;
    initialHostels?: { name: string }[] | null;
  }) => (
    <div>
      {accountUser?.name ?? "Guest"}
      {accountUser?.email}
    {accountUser?.role}
    {cityLinks}
    {cityPages?.map((page) => `pages:${page.href}:${page.hostelCount}`)}
    {`tab:${initialCategory}`}
    {initialHostels === null ? "browser-loads" : initialHostels?.map((h) => h.name).join(",")}
  </div>
  ),
}));

import HomePage, { metadata } from "./page";

type HomePageProps = Parameters<typeof HomePage>[0];
const homePageRequiresProps: undefined extends HomePageProps ? false : true = true;
void homePageRequiresProps;

describe("HomePage", () => {
  beforeEach(() => {
    mocks.getCityLinks.mockResolvedValue([]);
    mocks.loadInitialHomeHostels.mockResolvedValue(null);
  });

  it("renders crawlable links to the city pages", async () => {
    mocks.auth.mockResolvedValue(null);
    mocks.getCityLinks.mockResolvedValue([{ slug: "lahore", name: "Lahore", hostelCount: 20 }]);

    const markup = renderToStaticMarkup(await HomePage({}));

    expect(markup).toContain('href="/hostels-in/lahore"');
    expect(markup).toContain("Hostels in Lahore");
  });

  it("gives the home page each city's address and hostel count for the row links", async () => {
    mocks.auth.mockResolvedValue(null);
    mocks.getCityLinks.mockResolvedValue([{ slug: "lahore", name: "Lahore", hostelCount: 20 }]);

    const markup = renderToStaticMarkup(await HomePage({}));

    expect(markup).toContain("pages:/hostels-in/lahore:20");
  });

  it("passes the authenticated user's display details to the browse header", async () => {
    mocks.auth.mockResolvedValue({
      user: {
        name: "Alex Student",
        email: "student@example.com",
        role: "STUDENT",
      },
    });

    const markup = renderToStaticMarkup(await HomePage({}));

    expect(markup).toContain("Alex Student");
    expect(markup).toContain("student@example.com");
    expect(markup).toContain("STUDENT");
  });

  it("passes an anonymous state when no session exists", async () => {
    mocks.auth.mockResolvedValue(null);

    const markup = renderToStaticMarkup(await HomePage({}));

    expect(markup).toContain("Guest");
  });

  it.each([
    ["OWNER", "/owner"],
    ["ADMIN", "/admin"],
  ] as const)("redirects %s accounts to their dashboard", async (role, destination) => {
    mocks.auth.mockResolvedValue({ user: { role } });
    mocks.getCityLinks.mockClear();
    mocks.loadInitialHomeHostels.mockClear();

    await expect(HomePage({})).rejects.toThrow(`REDIRECT:${destination}`);
    expect(mocks.getCityLinks).not.toHaveBeenCalled();
    expect(mocks.loadInitialHomeHostels).not.toHaveBeenCalled();
  });

  it("passes the server-rendered listings to the home page", async () => {
    mocks.auth.mockResolvedValue(null);
    mocks.loadInitialHomeHostels.mockResolvedValue([{ name: "Green View" }, { name: "Blue Door" }]);

    const markup = renderToStaticMarkup(await HomePage({}));

    expect(markup).toContain("Green View,Blue Door");
  });

  it("opens the tab named in the address and loads that tab's listings", async () => {
    mocks.auth.mockResolvedValue(null);

    const markup = renderToStaticMarkup(
      await HomePage({ searchParams: Promise.resolve({ category: "women" }) }),
    );

    expect(mocks.loadInitialHomeHostels).toHaveBeenCalledWith("women");
    expect(markup).toContain("tab:women");
  });

  it("opens the first tab when the address names a tab that does not exist", async () => {
    mocks.auth.mockResolvedValue(null);

    const markup = renderToStaticMarkup(
      await HomePage({ searchParams: Promise.resolve({ category: "nope" }) }),
    );

    expect(mocks.loadInitialHomeHostels).toHaveBeenCalledWith("all");
    expect(markup).toContain("tab:all");
  });

  it("points search engines at the plain home page for every tab address", () => {
    expect(metadata.alternates?.canonical).toBe("/");
  });

  it("tells the home page to load listings itself when the server could not", async () => {
    mocks.auth.mockResolvedValue(null);

    expect(renderToStaticMarkup(await HomePage({}))).toContain("browser-loads");
  });
});
