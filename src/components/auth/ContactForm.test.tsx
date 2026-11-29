import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { ContactForm, validateContactFields } from "./ContactForm";

describe("ContactForm", () => {
  it("renders labelled fields whose limits match the contact API schema", () => {
    const markup = renderToStaticMarkup(<ContactForm />);

    expect(markup).toContain("<span>Name</span>");
    expect(markup).toContain('maxLength="100"');
    expect(markup).toContain('maxLength="254"');
    expect(markup).toContain('maxLength="200"');
    expect(markup).toContain('maxLength="5000"');
    expect(markup).toContain("At least 20 characters");
  });

  it("uses provided defaults for name and email only", () => {
    const markup = renderToStaticMarkup(
      <ContactForm defaultEmail="a@example.com" defaultName="Ayesha" />,
    );

    expect(markup).toContain('value="Ayesha"');
    expect(markup).toContain('value="a@example.com"');
  });
});

describe("ContactForm accessibility", () => {
  it("keeps the character counter out of the message field's accessible name", () => {
    const markup = renderToStaticMarkup(<ContactForm />);
    const label = /<label[^>]*>(?:(?!<\/label>).)*<span>Message<\/span>.*?<\/label>/s.exec(markup)?.[0] ?? "";
    const describedBy = /<textarea[^>]*aria-describedby="([^"]+)"/.exec(markup)?.[1];

    expect(label).not.toContain("At least 20 characters");
    expect(describedBy).toBeTruthy();
    expect(markup).toContain(`id="${describedBy}"`);
    expect(markup).toMatch(new RegExp(`id="${describedBy}"[^>]*>At least 20 characters`));
  });

  it("asks for the mobile email keyboard without autocapitalisation", () => {
    const markup = renderToStaticMarkup(<ContactForm />);

    expect(markup).toContain('inputMode="email"');
    expect(markup).toContain('autoCapitalize="none"');
  });
});

describe("validateContactFields", () => {
  const valid = {
    name: "Ayesha",
    email: "a@example.com",
    subject: "Booking question",
    message: "I would like to ask about my booking please.",
  };

  it("accepts a complete message", () => {
    expect(validateContactFields(valid)).toBeNull();
  });

  it.each([
    [{ name: "  " }, /name/i],
    [{ email: "not-an-email" }, /email/i],
    [{ email: "" }, /email/i],
    [{ subject: "" }, /subject/i],
    [{ message: "too short" }, /at least 20 characters/i],
  ])("rejects %j", (override, expected) => {
    expect(validateContactFields({ ...valid, ...override })).toMatch(expected);
  });

  it("counts the trimmed message, not padding", () => {
    expect(validateContactFields({ ...valid, message: `${" ".repeat(30)}hi` })).toMatch(/at least 20/i);
  });
});
