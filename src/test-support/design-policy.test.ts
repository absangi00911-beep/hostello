import { describe, expect, it } from "vitest";
import { readSourceFiles } from "./source-files";

const files = readSourceFiles();

function offenders(pattern: RegExp, allow: (file: string, match: string) => boolean = () => false) {
  return files.flatMap(({ file, text }) =>
    [...text.matchAll(pattern)]
      .filter((match) => !allow(file, match[0]))
      .map((match) => `${file}:${text.slice(0, match.index).split("\n").length}  ${match[0]}`),
  );
}

describe("design tokens (DESIGN.md)", () => {
  it("uses semantic colour tokens, not arbitrary hex values, in class names", () => {
    // #a66a18 is the rating-star amber: the brand palette has no amber dark enough for the
    // 3:1 contrast a non-text icon needs on white, so it is the one deliberate exception.
    const found = offenders(
      /\b[a-z-]+-\[#[0-9a-fA-F]{3,8}\]/g,
      (_file, match) => match.toLowerCase().endsWith("[#a66a18]"),
    );
    expect(found, "use a token from globals.css instead").toEqual([]);
  });

  it("keeps surfaces solid: no backdrop blur or frosted glass", () => {
    expect(offenders(/backdrop-blur/g), "glass effects are outside the HostelLo identity and costly on budget phones").toEqual([]);
  });

  it("has no tints left over from the retired green theme", () => {
    expect(offenders(/rgb\((?:29[ _]42[ _]34|47[ _]101[ _]73)/g)).toEqual([]);
  });

  it("builds status badges with StatusBadge, not hand-rolled pills", () => {
    const found = offenders(/rounded-full[^"`]*px-\[10px\][^"`]*py-\[2px\]/g);
    expect(found, "use components/ui/StatusBadge").toEqual([]);
  });
});
