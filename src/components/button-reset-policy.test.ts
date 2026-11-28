import { readFileSync, readdirSync, statSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";

/**
 * The app imports Tailwind's theme and utilities but not its base layer
 * (see src/app/globals.css), so a bare <button> keeps the browser defaults: a 2px
 * outset border, a grey background and padding. On a blue button that reads as a
 * bevelled edge; on a text-link button it turns the link into a grey box.
 *
 * Every <button> therefore has to say what its border is. A width utility
 * (`border`, `border-0`, `border-2`, ...) does it; a colour such as `border-line` on
 * its own does not, because the outset style and 2px width would stay. Buttons
 * styled inline (`style={{ border: 0 }}`) or with a computed `className={...}` are
 * out of scope here: this only checks literal class strings.
 */
const WIDTH_UTILITY = /^border(-\d+|-\[[\d.]+(px|rem|em)\])?$/;

function sourceFiles(dir: string): string[] {
  return readdirSync(dir).flatMap((name) => {
    const path = join(dir, name);
    if (statSync(path).isDirectory()) return sourceFiles(path);
    return path.endsWith(".tsx") && !path.endsWith(".test.tsx") ? [path] : [];
  });
}

/** The opening tag of every `<button ...>`, tolerant of `=>` and `>` inside attributes. */
function buttonOpeningTags(source: string): { tag: string; line: number }[] {
  const tags: { tag: string; line: number }[] = [];
  let index = source.indexOf("<button");
  while (index !== -1) {
    if (/[\s>]/.test(source[index + "<button".length] ?? "")) {
      let depth = 0;
      let inString = false;
      let end = index + "<button".length;
      for (; end < source.length; end += 1) {
        const char = source[end];
        if (depth === 0 && char === '"') inString = !inString;
        else if (inString) continue;
        else if (char === "{") depth += 1;
        else if (char === "}") depth -= 1;
        else if (char === ">" && depth === 0) break;
      }
      tags.push({
        tag: source.slice(index, end + 1),
        line: source.slice(0, index).split("\n").length,
      });
      index = source.indexOf("<button", end);
    } else {
      index = source.indexOf("<button", index + 1);
    }
  }
  return tags;
}

function missingBorderReset(tag: string): boolean {
  if (/\bstyle=\{\{[^}]*\bborder\b/.test(tag)) return false;
  if (/\bclassName=\{/.test(tag)) return false;
  const literal = tag.match(/\bclassName="([^"]*)"/)?.[1];
  if (literal === undefined) return true;
  return !literal.split(/\s+/).some((token) => WIDTH_UTILITY.test(token));
}

describe("button border reset policy", () => {
  it("gives every <button> an explicit border width so browser defaults never show", () => {
    const offenders = sourceFiles("src").flatMap((file) =>
      buttonOpeningTags(readFileSync(file, "utf8"))
        .filter(({ tag }) => missingBorderReset(tag))
        .map(({ line }) => `${file.replaceAll("\\", "/")}:${line}`),
    );

    expect(
      offenders,
      `buttons relying on the browser's default border (add border-0, or border for an outlined button): ${offenders.join(", ")}`,
    ).toEqual([]);
  });

  it("detects the cases it exists for", () => {
    expect(missingBorderReset('<button className="rounded-lg bg-brand px-4">')).toBe(true);
    expect(missingBorderReset('<button className="border-line rounded-lg">')).toBe(true);
    expect(missingBorderReset('<button className="hover:border-brand rounded-lg">')).toBe(true);
    expect(missingBorderReset("<button>")).toBe(true);
    expect(missingBorderReset('<button className="rounded-lg border-0 bg-brand">')).toBe(false);
    expect(missingBorderReset('<button className="rounded-lg border border-line">')).toBe(false);
    expect(missingBorderReset('<button className="border-2 border-brand">')).toBe(false);
    expect(missingBorderReset('<button style={{ border: 0, color: "#fff" }}>')).toBe(false);
    expect(missingBorderReset("<button className={buttonClass}>")).toBe(false);
  });

  it("finds opening tags even with arrow functions and > inside class strings", () => {
    const source = [
      "<button",
      '  className="[&>svg]:size-4 rounded-lg"',
      "  onClick={() => run()}",
      '  type="button"',
      ">",
      "  Go",
      "</button>",
      "<buttonGroup />",
    ].join("\n");

    const tags = buttonOpeningTags(source);
    expect(tags).toHaveLength(1);
    expect(tags[0].tag).toContain("onClick={() => run()}");
    expect(tags[0].line).toBe(1);
  });
});
