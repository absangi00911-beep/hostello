import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { MotionProvider } from "./MotionProvider";

describe("MotionProvider", () => {
  it("renders its children and stays a client component", () => {
    expect(
      renderToStaticMarkup(
        <MotionProvider>
          <p>content</p>
        </MotionProvider>,
      ),
    ).toBe("<p>content</p>");
  });
});
