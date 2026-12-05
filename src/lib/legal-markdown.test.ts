import { describe, expect, it } from "vitest";
import { legalHeadingId, parseInline, parseLegalMarkdown } from "@/lib/legal-markdown";

describe("legalHeadingId", () => {
  it("gives numbered sections a stable id and slugs the rest", () => {
    expect(legalHeadingId("15. Your information and privacy")).toBe("section-15");
    expect(legalHeadingId("HostelLo Terms of Service")).toBe("hostello-terms-of-service");
  });
});

describe("parseInline", () => {
  it("reads bold lead-ins and keeps the text around them", () => {
    expect(parseInline("**1.1 Who we are.** HostelLo runs it.")).toEqual([
      { type: "bold", children: [{ type: "text", text: "1.1 Who we are." }] },
      { type: "text", text: " HostelLo runs it." },
    ]);
  });

  it("turns email addresses into mailto links without swallowing punctuation", () => {
    expect(parseInline("Write to privacy@hostello.pk.")).toEqual([
      { type: "text", text: "Write to " },
      { type: "link", href: "mailto:privacy@hostello.pk", text: "privacy@hostello.pk" },
      { type: "text", text: "." },
    ]);
  });

  it("links the site's own pages and turns own-site URLs into in-app paths", () => {
    expect(parseInline("See hostello.pk/contact or [the policy](https://hostello.pk/privacy).")).toEqual([
      { type: "text", text: "See " },
      { type: "link", href: "/contact", text: "hostello.pk/contact" },
      { type: "text", text: " or " },
      { type: "link", href: "/privacy", text: "the policy" },
      { type: "text", text: "." },
    ]);
  });

  it("keeps external https links and drops unsafe ones to plain text", () => {
    expect(parseInline("[Safepay](https://getsafepay.com/terms)")).toEqual([
      { type: "link", href: "https://getsafepay.com/terms", text: "Safepay" },
    ]);
    expect(parseInline("[click](javascript:alert(1))")).not.toContainEqual(
      expect.objectContaining({ type: "link" }),
    );
    expect(parseInline("[odd](//evil.example/x)")).toEqual([{ type: "text", text: "odd" }]);
  });

  it("finds links inside bold text", () => {
    expect(parseInline("**Email privacy@hostello.pk**")).toEqual([
      {
        type: "bold",
        children: [
          { type: "text", text: "Email " },
          { type: "link", href: "mailto:privacy@hostello.pk", text: "privacy@hostello.pk" },
        ],
      },
    ]);
  });
});

describe("parseLegalMarkdown", () => {
  it("reads headings, joins wrapped paragraph lines and ignores blank lines", () => {
    const blocks = parseLegalMarkdown("# Title\n\n## 2. Definitions\n\nFirst line\nsecond line.\n\n\n");

    expect(blocks).toEqual([
      { type: "heading", level: 1, id: "title", text: "Title" },
      { type: "heading", level: 2, id: "section-2", text: "2. Definitions" },
      { type: "paragraph", content: [{ type: "text", text: "First line second line." }] },
    ]);
  });

  it("reads bullet and numbered lists", () => {
    const blocks = parseLegalMarkdown("- one\n- two\n\n1. first\n2. second");

    expect(blocks).toEqual([
      {
        type: "list",
        ordered: false,
        items: [[{ type: "text", text: "one" }], [{ type: "text", text: "two" }]],
      },
      {
        type: "list",
        ordered: true,
        items: [[{ type: "text", text: "first" }], [{ type: "text", text: "second" }]],
      },
    ]);
  });

  it("reads a table with a header row and escaped pipes", () => {
    const [table] = parseLegalMarkdown("| Term | Meaning |\n| --- | --- |\n| A \\| B | Both |");

    expect(table).toEqual({
      type: "table",
      header: [[{ type: "text", text: "Term" }], [{ type: "text", text: "Meaning" }]],
      rows: [[[{ type: "text", text: "A | B" }], [{ type: "text", text: "Both" }]]],
    });
  });

  it("reads a table without a header row", () => {
    const [table] = parseLegalMarkdown("| a | b |\n| c | d |");

    expect(table).toMatchObject({ type: "table", header: null });
    expect(table.type === "table" && table.rows).toHaveLength(2);
  });

  it("accepts Windows line endings", () => {
    expect(parseLegalMarkdown("## 1. A\r\n\r\ntext\r\n")).toHaveLength(2);
  });

  it("treats lines it does not understand as paragraphs instead of stalling", () => {
    const blocks = parseLegalMarkdown("### Not a heading\n\n|broken row\n\n  - indented");

    expect(blocks.map((block) => block.type)).toEqual(["paragraph", "paragraph", "paragraph"]);
  });
});
