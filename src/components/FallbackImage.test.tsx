import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { FallbackImage } from "./FallbackImage";

const fallback = <div data-testid="empty-state">No photo</div>;

describe("FallbackImage", () => {
  it("renders the photo, not the fallback, when there is an image URL", () => {
    const markup = renderToStaticMarkup(
      <FallbackImage alt="Front of the hostel" className="object-cover" fallback={fallback} fill sizes="100vw" src="/photos/front.jpg" />,
    );

    expect(markup).toContain("<img");
    expect(markup).toContain('alt="Front of the hostel"');
    expect(markup).toContain('class="object-cover"');
    expect(markup).toContain("front.jpg");
    expect(markup).not.toContain("empty-state");
  });

  it("passes next/image options through, so a hero photo keeps its priority and fill layout", () => {
    const markup = renderToStaticMarkup(
      <FallbackImage alt="Hero" fallback={fallback} fill priority sizes="100vw" src="/photos/hero.jpg" />,
    );

    // priority => a preload hint and an eager <img> (no loading="lazy"); fill => absolutely positioned
    expect(markup).toContain('<link rel="preload" as="image"');
    expect(markup).toContain("position:absolute");
    expect(markup).not.toContain('loading="lazy"');
  });

  it("keeps lazy loading for photos that are not marked as priority", () => {
    const markup = renderToStaticMarkup(
      <FallbackImage alt="Room" fallback={fallback} fill sizes="50vw" src="/photos/room.jpg" />,
    );

    expect(markup).toContain('loading="lazy"');
  });

  it.each([null, undefined, ""])("renders only the caller's own empty state when the URL is %p", (src) => {
    const markup = renderToStaticMarkup(<FallbackImage alt="Room" fallback={fallback} fill src={src} />);

    expect(markup).toBe('<div data-testid="empty-state">No photo</div>');
  });

  it("allows an empty fallback, so a failed photo can look like a hostel that has none", () => {
    expect(renderToStaticMarkup(<FallbackImage alt="" fallback={null} fill src={null} />)).toBe("");
  });
});
