import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { AvatarImage } from "./AvatarImage";

const props = {
  alt: "Amina Khan",
  className: "h-10 w-10 rounded-full",
  fallback: <span data-testid="initials">AK</span>,
  height: 40,
  width: 40,
};

describe("AvatarImage", () => {
  it("renders the photo, not the fallback, when there is an image URL", () => {
    const markup = renderToStaticMarkup(<AvatarImage {...props} src="https://cdn.example.com/amina.jpg" />);

    expect(markup).toContain("<img");
    expect(markup).toContain('alt="Amina Khan"');
    expect(markup).toContain('class="h-10 w-10 rounded-full"');
    expect(markup).toContain("amina.jpg");
    expect(markup).not.toContain("initials");
  });

  it.each([null, undefined, ""])("renders only the fallback when the URL is %p", (src) => {
    const markup = renderToStaticMarkup(<AvatarImage {...props} src={src} />);

    expect(markup).toBe('<span data-testid="initials">AK</span>');
  });

  it("leaves the fallback's own markup untouched so each avatar keeps its size and colours", () => {
    const markup = renderToStaticMarkup(
      <AvatarImage
        {...props}
        fallback={<span aria-hidden="true" className="grid h-[88px] w-[88px] bg-brand-soft">AK</span>}
        src={null}
      />,
    );

    expect(markup).toBe('<span aria-hidden="true" class="grid h-[88px] w-[88px] bg-brand-soft">AK</span>');
  });
});
