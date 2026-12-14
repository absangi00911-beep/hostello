import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";

// Tailwind finds classes by reading the source text, not by running it. A class glued straight
// onto a template expression, as in `md:flex${open ? " x" : ""}`, is read as one invalid token
// (`md:flex${open`), so the class is never generated and its style silently does not apply.
// Leave a space between the last class and `${`.
describe("Tailwind classes in template literals", () => {
  it("never glues a variant class onto a ${...} expression", () => {
    const srcDir = join(process.cwd(), "src");
    const files = (readdirSync(srcDir, { recursive: true }) as string[]).filter(
      (file) => file.endsWith(".tsx") && !file.includes(".test."),
    );
    const offenders: string[] = [];

    for (const file of files) {
      readFileSync(join(srcDir, file), "utf8")
        .split("\n")
        .forEach((line, index) => {
          for (const match of line.matchAll(/([^\s`'"{}(),;=<>]+)\$\{/g)) {
            const token = match[1];
            const looksLikeVariantClass =
              token.includes(":") &&
              !token.endsWith(":") &&
              !token.startsWith("/") &&
              !/^(https?|mailto|tel):/.test(token);
            if (looksLikeVariantClass) offenders.push(`${file}:${index + 1} ${token}`);
          }
        });
    }

    expect(offenders).toEqual([]);
  });
});
