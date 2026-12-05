import { describe, expect, it } from "vitest";
import { readSourceFiles } from "./source-files";

/**
 * Next.js fails `next build` when a route.ts exports anything but HTTP handlers and route
 * config. Unit tests import the file directly and never notice, so this guards it here.
 * Put shared constants and helpers in src/lib instead.
 */
const ALLOWED =
  /^export\s+(?:async\s+function\s+(?:GET|POST|PUT|PATCH|DELETE|HEAD|OPTIONS)\b|const\s+(?:dynamic|revalidate|runtime|maxDuration|fetchCache|preferredRegion|dynamicParams)\b|const\s*\{\s*(?:GET|POST)(?:\s*,\s*(?:GET|POST))*\s*\}\s*=)/;

describe("route files", () => {
  it("export only HTTP handlers and route config", () => {
    const found = readSourceFiles([".ts"])
      .filter(({ file }) => /\/route\.ts$/.test(file))
      .flatMap(({ file, text }) =>
        text
          .split("\n")
          .map((line, index) => ({ line, number: index + 1 }))
          .filter(({ line }) => line.startsWith("export ") && !ALLOWED.test(line))
          .map(({ line, number }) => `${file}:${number}  ${line.trim()}`),
      );
    expect(found, "move this out of route.ts into src/lib").toEqual([]);
  });
});
