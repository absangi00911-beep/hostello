import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { PageSkeleton } from "@/components/states/PageSkeleton";
import { LoadingButton, LoadingLabel } from "./LoadingButton";
import { ProgressBar } from "./ProgressBar";
import { Skeleton, SkeletonCard, SkeletonText } from "./Skeleton";
import { Spinner } from "./Spinner";

describe("Spinner", () => {
  it("is hidden from assistive tech unless it has a label", () => {
    const plain = renderToStaticMarkup(<Spinner />);
    expect(plain).toContain('aria-hidden="true"');
    expect(plain).not.toContain('role="status"');

    const labelled = renderToStaticMarkup(<Spinner label="Finding stays" />);
    expect(labelled).toContain('role="status"');
    expect(labelled).toContain("Finding stays");
  });

  it("only spins for visitors who have not asked for reduced motion", () => {
    expect(renderToStaticMarkup(<Spinner />)).toContain("motion-safe:animate-spin");
  });
});

describe("Skeleton", () => {
  it("pulses only with motion-safe and hides itself from assistive tech", () => {
    const markup = renderToStaticMarkup(<Skeleton className="h-4 w-1/2" />);
    expect(markup).toContain("motion-safe:animate-pulse");
    expect(markup).toContain('aria-hidden="true"');
  });

  it("defaults to rounded-md but lets callers choose another radius", () => {
    expect(renderToStaticMarkup(<Skeleton className="h-4" />)).toContain("rounded-md");
    const custom = renderToStaticMarkup(<Skeleton className="h-4 rounded-xl" />);
    expect(custom).toContain("rounded-xl");
    expect(custom).not.toContain("rounded-md");
  });

  it("renders the requested number of text lines and a card", () => {
    expect(renderToStaticMarkup(<SkeletonText lines={4} />).match(/animate-pulse/g)).toHaveLength(4);
    expect(renderToStaticMarkup(<SkeletonCard />)).toContain("aspect-[1.28]");
  });
});

describe("ProgressBar", () => {
  it("reports determinate progress", () => {
    const markup = renderToStaticMarkup(<ProgressBar label="Upload" max={4} value={1} />);
    expect(markup).toContain('role="progressbar"');
    expect(markup).toContain('aria-valuenow="1"');
    expect(markup).toContain('aria-valuemax="4"');
    expect(markup).toContain("width:25%");
  });

  it("clamps out-of-range values", () => {
    expect(renderToStaticMarkup(<ProgressBar label="Upload" value={250} />)).toContain("width:100%");
    expect(renderToStaticMarkup(<ProgressBar label="Upload" value={-5} />)).toContain("width:0%");
  });

  it("omits aria-valuenow when indeterminate", () => {
    const markup = renderToStaticMarkup(<ProgressBar label="Upload" />);
    expect(markup).not.toContain("aria-valuenow");
    expect(markup).toContain("progress-indeterminate");
  });
});

describe("LoadingButton", () => {
  it("shows the label and no spinner when idle", () => {
    const markup = renderToStaticMarkup(<LoadingButton>Save</LoadingButton>);
    expect(markup).toContain("Save");
    expect(markup).not.toContain("animate-spin");
    expect(markup).not.toContain("aria-busy");
  });

  it("shows a spinner, loading text and busy state while loading", () => {
    const markup = renderToStaticMarkup(
      <LoadingButton loading loadingText="Saving…">
        Save
      </LoadingButton>,
    );
    expect(markup).toContain("Saving…");
    expect(markup).not.toContain(">Save<");
    expect(markup).toContain("animate-spin");
    expect(markup).toContain('aria-busy="true"');
    expect(markup).toContain('aria-disabled="true"');
  });

  it("uses the shared 44px button recipe", () => {
    expect(renderToStaticMarkup(<LoadingButton size="md">Go</LoadingButton>)).toContain("min-h-11");
  });
});

describe("LoadingLabel", () => {
  it("swaps children for a spinner and text while loading", () => {
    const idle = renderToStaticMarkup(
      <LoadingLabel loading={false} loadingText="Loading…">
        Load more
      </LoadingLabel>,
    );
    expect(idle).toBe("Load more");
    const busy = renderToStaticMarkup(
      <LoadingLabel loading loadingText="Loading…">
        Load more
      </LoadingLabel>,
    );
    expect(busy).toContain("Loading…");
    expect(busy).toContain("animate-spin");
  });
});

describe("PageSkeleton", () => {
  it.each(["grid", "list", "detail"] as const)("announces loading once for the %s layout", (variant) => {
    const markup = renderToStaticMarkup(<PageSkeleton variant={variant} />);
    expect(markup).toContain('role="status"');
    expect(markup).toContain('aria-busy="true"');
    expect(markup).toContain('id="main-content"');
    expect(markup.match(/role="status"/g)).toHaveLength(1);
  });
});
