import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import { SignupForm, validateSignupPassword } from "./SignupForm";

vi.mock("next-auth/react", () => ({ signIn: vi.fn() }));
vi.mock("next/navigation", () => ({
  useRouter: () => ({ refresh: vi.fn(), replace: vi.fn() }),
}));

describe("SignupForm", () => {
  it("keeps native required-field validation enabled", () => {
    const markup = renderToStaticMarkup(<SignupForm initialRole="STUDENT" />);

    expect(markup).not.toMatch(/noValidate=/i);
  });
});

describe("validateSignupPassword", () => {
  it("accepts a password that meets the server rules", () => {
    expect(validateSignupPassword("Mango7Lantern")).toBeNull();
  });

  it("rejects short passwords", () => {
    expect(validateSignupPassword("Ab1")).toMatch(/at least 8/);
  });

  it("requires an uppercase letter and a number", () => {
    expect(validateSignupPassword("hostel123")).toMatch(/uppercase/);
    expect(validateSignupPassword("Hostelabc")).toMatch(/number/);
  });

  it("rejects very common passwords", () => {
    expect(validateSignupPassword("Password1")).toMatch(/too common/);
    expect(validateSignupPassword("P@ssw0rd")).toMatch(/too common/);
  });

  it("links the policies in a new tab so a half-filled form is not lost", () => {
    const markup = renderToStaticMarkup(<SignupForm initialRole="STUDENT" />);

    for (const [href, name] of [["/terms", "Terms of Service"], ["/privacy", "Privacy Policy"]]) {
      const link = new RegExp(`<a[^>]*href="${href}"[^>]*>${name}<span class="sr-only"> \\(opens in a new tab\\)</span></a>`).exec(markup)?.[0] ?? "";
      expect(link, `${name} link`).toContain('target="_blank"');
      expect(link).toContain('rel="noopener noreferrer"');
    }
  });

  it("does not claim agreement: nothing records consent yet", () => {
    const markup = renderToStaticMarkup(<SignupForm initialRole="STUDENT" />);

    expect(markup).toContain("Before you sign up, you can read our");
    expect(markup).not.toMatch(/you agree|by (signing|creating)|i agree|accept/i);
    expect(markup).not.toContain('type="checkbox"');
  });
});
