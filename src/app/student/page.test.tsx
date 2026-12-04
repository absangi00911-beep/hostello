import { renderToStaticMarkup } from "react-dom/server";
import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({ auth: vi.fn() }));

vi.mock("@/lib/auth/config", () => ({ auth: mocks.auth }));
vi.mock("next/navigation", () => ({
  useRouter: () => ({ refresh: vi.fn() }),
  redirect: (destination: string) => {
    throw new Error(`NEXT_REDIRECT:${destination}`);
  },
}));

import StudentOverviewRoute from "./page";

describe("StudentOverviewRoute", () => {
  beforeEach(() => {
    mocks.auth.mockReset();
  });

  it("sends anonymous visitors to login and returns them here", async () => {
    mocks.auth.mockResolvedValue(null);

    await expect(StudentOverviewRoute()).rejects.toThrow("NEXT_REDIRECT:/login?callbackUrl=%2Fstudent");
  });

  it.each([
    ["OWNER", "/owner"],
    ["ADMIN", "/admin"],
  ] as const)("sends %s users to their own workspace", async (role, destination) => {
    mocks.auth.mockResolvedValue({ user: { id: "u1", role } });

    await expect(StudentOverviewRoute()).rejects.toThrow(`NEXT_REDIRECT:${destination}`);
  });

  it("greets the student by first name inside the student frame", async () => {
    mocks.auth.mockResolvedValue({ user: { id: "s1", name: "Ayesha Khan", role: "STUDENT" } });

    const markup = renderToStaticMarkup(await StudentOverviewRoute());

    expect(markup).toMatch(/<h1[^>]*>Good (morning|afternoon|evening), Ayesha<\/h1>/);
    expect(markup).toContain('aria-label="Account sections"');
    expect(markup).toContain("Loading your overview…");
    expect(markup.match(/id="main-content"/g)).toHaveLength(1);
    expect(markup).toMatch(/<a[^>]*aria-current="page"[^>]*href="\/student"/);
  });
});
