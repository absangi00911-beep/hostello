import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import {
  HostelCardSkeleton,
  HostelCardSkeletonGrid,
  HostelHomeSkeleton,
} from "./HostelCardSkeleton";

describe("hostel card skeletons", () => {
  it("matches the card: 1.05 photo, title lines, price and an area/rating line", () => {
    const markup = renderToStaticMarkup(<HostelCardSkeleton />);

    expect(markup).toContain("aspect-[1.05]");
    expect(markup).toContain("aria-hidden=\"true\"");
    // photo + 2 title lines + price + area + rating
    expect(markup.match(/skeleton-shimmer/g)).toHaveLength(6);
  });

  it("renders the requested number of cards in a responsive grid", () => {
    const markup = renderToStaticMarkup(<HostelCardSkeletonGrid count={5} />);

    expect(markup).toContain("grid-cols-[repeat(auto-fill");
    expect(markup.match(/aspect-\[1\.05\]/g)).toHaveLength(5);
  });

  it("announces the home loading state once, for screen readers", () => {
    const markup = renderToStaticMarkup(<HostelHomeSkeleton />);

    expect(markup.match(/role="status"/g)).toHaveLength(1);
    expect(markup).toContain("Finding stays…");
  });
});
