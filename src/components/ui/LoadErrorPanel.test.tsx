import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { LoadErrorPanel } from "./LoadErrorPanel";

describe("LoadErrorPanel", () => {
  it("announces the message as an alert with the semantic danger pattern", () => {
    const markup = renderToStaticMarkup(
      <LoadErrorPanel message="Could not load your trips." onRetry={() => {}} />,
    );

    expect(markup).toContain('role="alert"');
    expect(markup).toContain("Could not load your trips.");
    expect(markup).toContain("border-danger");
    expect(markup).toContain("text-danger");
    expect(markup).not.toMatch(/#[0-9a-f]{6}/i);
  });

  it("offers a full-size retry button that cannot submit a form", () => {
    const markup = renderToStaticMarkup(
      <LoadErrorPanel message="x" onRetry={() => {}} />,
    );

    expect(markup).toMatch(/<button[^>]*type="button"[^>]*>Try again<\/button>/);
    expect(markup).toContain("min-h-11");
  });

  it("allows a more specific retry label", () => {
    const markup = renderToStaticMarkup(
      <LoadErrorPanel message="x" onRetry={() => {}} retryLabel="Reload analytics" />,
    );

    expect(markup).toContain(">Reload analytics</button>");
  });
});
