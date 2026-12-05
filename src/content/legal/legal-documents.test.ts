import { describe, expect, it } from "vitest";
import { parseLegalMarkdown, type LegalDocumentSource } from "@/lib/legal-markdown";
import { PRIVACY_POLICY } from "./privacy";
import { TERMS_OF_SERVICE } from "./terms";

/** Section and clause numbers a document defines: `## 7. Title` and `**7.2 Title.**`. */
function numbering(source: LegalDocumentSource) {
  const sections: number[] = [];
  const clauses = new Map<number, number[]>();
  const misplaced: string[] = [];
  let current = 0;

  for (const line of source.markdown.split("\n")) {
    const section = /^## (\d+)\. /.exec(line);
    if (section) {
      current = Number(section[1]);
      sections.push(current);
      continue;
    }
    const clause = /^\*\*(\d+)\.(\d+)\b/.exec(line);
    if (clause) {
      const number = Number(clause[1]);
      clauses.set(number, [...(clauses.get(number) ?? []), Number(clause[2])]);
      if (number !== current) misplaced.push(`${clause[1]}.${clause[2]} in section ${current}`);
    }
  }
  return { sections, clauses, misplaced };
}

const OUTLINES = new Map<LegalDocumentSource, ReturnType<typeof numbering>>([
  [TERMS_OF_SERVICE, numbering(TERMS_OF_SERVICE)],
  [PRIVACY_POLICY, numbering(PRIVACY_POLICY)],
]);

function exists(source: LegalDocumentSource, reference: string): boolean {
  const outline = OUTLINES.get(source);
  if (!outline) return false;
  if (!reference.includes(".")) return outline.sections.includes(Number(reference));
  const [section, clause] = reference.split(".").map(Number);
  return outline.clauses.get(section)?.includes(clause) ?? false;
}

// "section 7.3", "sections 6, 7 and 19 to 22". A "Terms " prefix points at the Terms of Service.
const REFERENCE =
  /(Terms )?\bsections?\s+(\d+(?:\.\d+)?(?:(?:,\s*|\s+and\s+|\s+or\s+|\s+to\s+)\d+(?:\.\d+)?)*)/gi;

/** The section numbers in a reference list, with ranges such as "19 to 22" spelled out. */
function referencedNumbers(list: string): string[] {
  const numbers: string[] = [];
  let previous: string | undefined;
  for (const match of list.matchAll(/(\s+to\s+)?(\d+(?:\.\d+)?)/g)) {
    const number = match[2];
    if (match[1] && previous && !previous.includes(".") && !number.includes(".")) {
      for (let n = Number(previous) + 1; n < Number(number); n += 1) numbers.push(String(n));
    }
    numbers.push(number);
    previous = number;
  }
  return numbers;
}

describe.each([
  ["Terms of Service", TERMS_OF_SERVICE],
  ["Privacy Policy", PRIVACY_POLICY],
])("%s", (_name, source) => {
  it("starts with a title and numbers its sections 1, 2, 3 in order", () => {
    expect(parseLegalMarkdown(source.markdown)[0]).toMatchObject({ type: "heading", level: 1 });

    const { sections } = numbering(source);
    expect(sections.length).toBeGreaterThan(3);
    expect(sections).toEqual(sections.map((_, index) => index + 1));
  });

  it("numbers the clauses of each section 1, 2, 3 in order, inside that section", () => {
    const { clauses, misplaced } = numbering(source);

    expect(misplaced).toEqual([]);
    for (const [section, numbers] of clauses) {
      expect(numbers, `clauses of section ${section}`).toEqual(numbers.map((_, index) => index + 1));
    }
  });

  it("has a valid update date and no leftover placeholders", () => {
    expect(source.updated).toMatch(/^\d{4}-\d{2}-\d{2}$/);
    expect(Number.isNaN(new Date(`${source.updated}T00:00:00Z`).getTime())).toBe(false);
    expect(source.markdown).not.toMatch(/\bTODO\b|\bTBD\b|\bXXX\b|\[\[|lorem ipsum/i);
  });

  it("points every 'section N' reference at a section or clause that exists", () => {
    const missing: string[] = [];

    for (const match of source.markdown.matchAll(REFERENCE)) {
      const refersToTerms = Boolean(match[1]) || source === TERMS_OF_SERVICE;
      const target = refersToTerms ? TERMS_OF_SERVICE : PRIVACY_POLICY;
      for (const reference of referencedNumbers(match[2])) {
        if (!exists(target, reference)) missing.push(`${refersToTerms ? "Terms " : ""}section ${reference}`);
      }
    }

    expect(missing).toEqual([]);
  });
});

describe("Terms of Service date", () => {
  it("is the same date the page shows as last updated", () => {
    const stated = /last updated on (\d{1,2} [A-Z][a-z]+ \d{4})/.exec(TERMS_OF_SERVICE.markdown)?.[1];
    const shown = new Intl.DateTimeFormat("en-GB", {
      day: "numeric",
      month: "long",
      year: "numeric",
      timeZone: "UTC",
    }).format(new Date(`${TERMS_OF_SERVICE.updated}T00:00:00Z`));

    expect(stated).toBe(shown);
  });
});
