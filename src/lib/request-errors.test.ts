import { readFileSync, readdirSync, statSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";

import { describeRequestError } from "./request-errors";

describe("describeRequestError", () => {
  it("replaces the browser's own network wording with the call site's copy and a hint", () => {
    for (const browserText of [
      "Failed to fetch",
      "Load failed",
      "NetworkError when attempting to fetch resource.",
      "fetch failed",
    ]) {
      expect(
        describeRequestError(new TypeError(browserText), "Could not load your reviews."),
      ).toBe("Could not load your reviews. Check your connection and try again.");
    }
  });

  it("adds a full stop to fallback copy that lacks one", () => {
    expect(describeRequestError(new TypeError("Failed to fetch"), "Could not load bookings")).toBe(
      "Could not load bookings. Check your connection and try again.",
    );
    expect(describeRequestError(new TypeError("Failed to fetch"), "Could not load bookings?")).toBe(
      "Could not load bookings? Check your connection and try again.",
    );
  });

  it("does not repeat retry advice the fallback already gives", () => {
    const network = new TypeError("Failed to fetch");

    expect(describeRequestError(network, "Could not load analytics data. Please try again.")).toBe(
      "Could not load analytics data. Check your connection and try again.",
    );
    expect(describeRequestError(network, "Could not load. Try again later.")).toBe(
      "Could not load. Check your connection and try again.",
    );
    expect(describeRequestError(network, "Please try again.")).toBe(
      "Check your connection and try again.",
    );
  });

  it("keeps messages the app threw on purpose, such as ones from the server", () => {
    expect(
      describeRequestError(new Error("This booking was already cancelled."), "Could not cancel."),
    ).toBe("This booking was already cancelled.");
  });

  it("falls back when there is no usable message", () => {
    expect(describeRequestError(new Error(""), "Could not load.")).toBe("Could not load.");
    expect(describeRequestError(new Error("   "), "Could not load.")).toBe("Could not load.");
    expect(describeRequestError("boom", "Could not load.")).toBe("Could not load.");
    expect(describeRequestError(undefined, "Could not load.")).toBe("Could not load.");
  });
});

/**
 * A rejected `fetch` carries the browser's text ("Failed to fetch"), so UI code must
 * not print `error.message` straight from a catch block. Use describeRequestError.
 */
describe("request error policy", () => {
  // Matches the ternary even when Prettier wraps it over several lines.
  const RAW_MESSAGE = /instanceof Error\s*\?\s*\w+\.message\s*:/g;
  // Not a request: validates form input on the client.
  const ALLOWED = new Set(["src/lib/availability-alerts.ts"]);

  function sourceFiles(dir: string): string[] {
    return readdirSync(dir).flatMap((name) => {
      const path = join(dir, name);
      if (statSync(path).isDirectory()) {
        return name === "generated" || name === "api" ? [] : sourceFiles(path);
      }
      return /\.(ts|tsx)$/.test(path) && !/\.test\.tsx?$/.test(path) ? [path] : [];
    });
  }

  it("recognises the raw-message ternary on one line or wrapped over several", () => {
    const oneLine = 'cause instanceof Error ? cause.message : "Could not load."';
    const wrapped = 'cause instanceof Error\n  ? cause.message\n  : "Could not load."';

    expect([...oneLine.matchAll(RAW_MESSAGE)]).toHaveLength(1);
    expect([...wrapped.matchAll(RAW_MESSAGE)]).toHaveLength(1);
    expect([...'error.name === "AbortError"'.matchAll(RAW_MESSAGE)]).toHaveLength(0);
  });

  it("never prints a caught error's message without describeRequestError", () => {
    const offenders = sourceFiles("src")
      .map((file) => file.replaceAll("\\", "/"))
      .filter((file) => !ALLOWED.has(file))
      .flatMap((file) => {
        const source = readFileSync(file, "utf8");
        return [...source.matchAll(RAW_MESSAGE)].map(
          (match) => `${file}:${source.slice(0, match.index).split("\n").length}`,
        );
      });

    expect(
      offenders,
      `use describeRequestError(error, fallback) so a dropped connection doesn't show "Failed to fetch": ${offenders.join(", ")}`,
    ).toEqual([]);
  });
});
