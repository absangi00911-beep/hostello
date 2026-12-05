import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import {
  EmptyState,
  FilterTabs,
  PageHeader,
  Panel,
  Stat,
  StatStrip,
} from "./ownerUi";

describe("PageHeader", () => {
  it("renders one h1 with the description beneath", () => {
    const markup = renderToStaticMarkup(
      <PageHeader description="Manage things." title="Bookings" />,
    );

    expect(markup.match(/<h1/g)).toHaveLength(1);
    expect(markup).toContain("Bookings");
    expect(markup).toContain("Manage things.");
  });

  it("only adds an actions container when there are actions", () => {
    expect(renderToStaticMarkup(<PageHeader title="A" />)).not.toContain("flex-wrap items-center gap-2");
    const markup = renderToStaticMarkup(
      <PageHeader actions={<a href="/x">Go</a>} actionsClassName="hidden md:flex" title="A" />,
    );
    expect(markup).toContain("hidden md:flex");
    expect(markup).toContain("Go");
  });
});

describe("Panel", () => {
  it("links the section to its heading", () => {
    const markup = renderToStaticMarkup(
      <Panel id="rev" title="Revenue">
        body
      </Panel>,
    );

    expect(markup).toContain('aria-labelledby="rev-heading"');
    expect(markup).toContain('id="rev-heading"');
  });
});

describe("StatStrip", () => {
  it("exposes values as a labelled description list", () => {
    const markup = renderToStaticMarkup(
      <StatStrip label="Summary">
        <Stat label="Views" value="10" />
        <Stat label="Requests" value="2" />
      </StatStrip>,
    );

    expect(markup).toContain('<dl aria-label="Summary"');
    expect(markup.match(/<dt/g)).toHaveLength(2);
    expect(markup).toContain(">10<");
  });

  it("keeps the strip valid: only dt/dd inside each group, hints included", () => {
    const markup = renderToStaticMarkup(
      <StatStrip label="Summary">
        <Stat hint="64.1% of requests" label="Confirmed" value="41" />
      </StatStrip>,
    );

    expect(markup).not.toContain("<p");
    expect(markup.match(/<dd/g)).toHaveLength(2);
    expect(markup).toContain("64.1% of requests");
  });

  it("never truncates a figure, so long amounts stay readable on phones", () => {
    const markup = renderToStaticMarkup(<Stat emphasis label="Revenue" value="PKR 1,840,000" />);

    expect(markup).toContain("PKR 1,840,000");
    expect(markup).not.toContain("truncate");
  });

  it("gives the hero layout a full-width first row on phones", () => {
    const markup = renderToStaticMarkup(
      <StatStrip columns="hero" label="Hero">
        <Stat label="A" value="1" />
      </StatStrip>,
    );

    expect(markup).toContain("[&amp;&gt;div:first-child]:col-span-3");
  });
});

describe("FilterTabs", () => {
  const options = [
    { value: "ALL", label: "All" },
    { value: "LIVE", label: "Live" },
  ] as const;

  it("marks only the selected option as pressed", () => {
    const markup = renderToStaticMarkup(
      <FilterTabs label="Filter" onChange={vi.fn()} options={options} value="LIVE" />,
    );

    expect(markup).toContain('role="group"');
    expect(markup).toContain('aria-label="Filter"');
    expect(markup.match(/aria-pressed="true"/g)).toHaveLength(1);
    expect(markup.match(/aria-pressed="false"/g)).toHaveLength(1);
  });

  it("keeps 44px touch targets", () => {
    const markup = renderToStaticMarkup(
      <FilterTabs label="Filter" onChange={vi.fn()} options={options} value="ALL" />,
    );

    expect(markup.match(/min-h-11/g)).toHaveLength(2);
  });
});

describe("EmptyState", () => {
  it("shows a title, message and optional action", () => {
    const markup = renderToStaticMarkup(
      <EmptyState action={<a href="/new">Add</a>} title="Nothing here">
        Start by adding one.
      </EmptyState>,
    );

    expect(markup).toContain("Nothing here");
    expect(markup).toContain("Start by adding one.");
    expect(markup).toContain('href="/new"');
  });
});
