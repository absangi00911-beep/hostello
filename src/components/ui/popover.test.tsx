import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { Popover, PopoverContent } from "./popover";

describe("Popover", () => {
  it("renders nothing while closed", () => {
    expect(
      renderToStaticMarkup(
        <Popover open={false}>
          <PopoverContent portalled={false}>Panel</PopoverContent>
        </Popover>,
      ),
    ).toBe("");
  });

  it("renders its content in place when open and not portalled", () => {
    const markup = renderToStaticMarkup(
      <Popover open>
        <PopoverContent aria-label="Panel" portalled={false}>
          Panel body
        </PopoverContent>
      </Popover>,
    );

    expect(markup).toContain("Panel body");
    expect(markup).toContain('role="dialog"');
    expect(markup).toContain('aria-label="Panel"');
  });
});
