import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import { HostelSearchBar } from "./HostelSearchBar";
import { SearchDatePicker } from "./SearchDatePicker";
import { SearchLocationPicker } from "./SearchLocationPicker";
import { SearchPillPanelContent, SearchPillPanels } from "./SearchPillPanels";
import { SearchPillForm } from "./SearchPillForm";
import { getLocationOptions } from "./search-locations";

const noop = vi.fn();
const panelProps = {
  destination: "",
  highlightedLocation: "nearby",
  locationError: null,
  locationListId: "where-list",
  locationOptions: getLocationOptions(""),
  locationStatus: "idle" as const,
  onChooseCity: noop,
  onDoneStudents: noop,
  onHighlightLocation: noop,
  onSelectDate: noop,
  onSelectNearby: noop,
  onSelectOption: noop,
  onStudentCountChange: noop,
  searchError: null,
  selectedDate: "",
  studentCount: 1,
};

describe("HostelSearchBar", () => {
  it("renders a mobile search trigger and keeps the drawer closed until it is opened", () => {
    const markup = renderToStaticMarkup(
      <HostelSearchBar onSearch={vi.fn()} />,
    );

    expect(markup).toContain('aria-label="Start your search"');
    expect(markup).toContain('aria-label="Search hostels"');
    // The mobile search sheet is a Drawer: nothing of it is in the page until it opens.
    expect(markup).not.toContain("<dialog");
    expect(markup).not.toContain('data-slot="drawer-content"');
    expect(markup).not.toContain("<span>hostello</span>");
  });

  it("puts the brand above the search on phones, where this page has no site header", () => {
    const markup = renderToStaticMarkup(<HostelSearchBar onSearch={vi.fn()} />);

    const brand = markup.match(/<div class="hidden \[@media\(max-width:720px\)\]:block">(.*?)<\/div>/)?.[1] ?? "";
    expect(brand).toContain('aria-label="hostello home"');
    expect(brand).toContain("text-[30px]");
    expect(markup.indexOf('aria-label="hostello home"')).toBeLessThan(
      markup.indexOf('aria-label="Start your search"'),
    );
  });

  it("uses a full-width background while keeping search content aligned", () => {
    const markup = renderToStaticMarkup(
      <HostelSearchBar onSearch={vi.fn()} />,
    );

    expect(markup).toMatch(
      /<section class="[^"]*w-full[^"]*bg-surface[^"]*" aria-label="Search hostels">/,
    );
    expect(markup).toContain(
      "mx-auto w-[min(1920px,calc(100%-var(--page-gutter-total)))]",
    );
  });

  it("renders the search fields once in the page; the drawer holds a second copy only while open", () => {
    const markup = renderToStaticMarkup(
      <HostelSearchBar onSearch={vi.fn()} />,
    );

    expect(markup.match(/aria-label="Destination"/g)).toHaveLength(1);
    expect(markup.match(/aria-label="Move-in: Add a date"/g)).toHaveLength(1);
    expect(markup).not.toMatch(/<button[^>]*aria-label="Students"/);
    expect(markup.match(/<section[^>]*aria-label="Search hostels"/g)).toHaveLength(1);
    expect(markup.match(
      /Availability is checked only on the selected move-in date\./g,
    )).toHaveLength(1);
  });

  it("uses three equal sections with the search action grouped with guests", () => {
    const markup = renderToStaticMarkup(
      <HostelSearchBar onSearch={vi.fn()} />,
    );

    expect(markup.match(/grid-cols-3/g)).toHaveLength(1);
    expect(markup.split("before:bg-line").length - 1).toBe(2);
    expect(
      markup.match(
        /<div aria-label="Students and search"[^>]*role="group">[\s\S]*?Students[\s\S]*?students?[\s\S]*?aria-label="Search hostels"[\s\S]*?<\/div>/g,
      ),
    )
      .toHaveLength(1);
  });

  it("uses neutral token states without decorative shadows on search controls", () => {
    const markup = renderToStaticMarkup(
      <HostelSearchBar onSearch={vi.fn()} />,
    );

    expect(markup.split("hover:bg-surface-muted").length - 1).toBe(3);
    expect(markup.split("focus-within:bg-surface-muted").length - 1).toBe(2);
    expect(markup).not.toContain("hover:shadow-");
    expect(markup).not.toContain("focus-within:shadow-");
    expect(markup).not.toContain("focus-visible:shadow-");
    expect(markup.split("motion-reduce:transition-none").length - 1).toBe(3);
  });

  it("uses moderate corners and token-based surfaces for the search form", () => {
    const markup = renderToStaticMarkup(
      <SearchPillForm
        activePanel="where"
        destination=""
        formRef={{ current: null }}
        inDialog={false}
        locationListId="where-list"
        moveInDate=""
        onClearDestination={vi.fn()}
        onDestinationChange={vi.fn()}
        onDestinationFocus={vi.fn()}
        onKeyDown={vi.fn()}
        onSubmit={vi.fn()}
        onToggleDate={vi.fn()}
        onToggleStudents={vi.fn()}
        studentCount={1}
      >
        {null}
      </SearchPillForm>,
    );

    expect(markup).toContain("rounded-xl border border-line bg-surface");
    expect(markup).toContain("rounded-lg");
    expect(markup).toContain("bg-surface-muted");
    expect(markup).not.toContain("rounded-full");
    expect(markup).not.toContain("shadow-[");
  });

  it("shows destinations in a compact, icon-led suggestion panel", () => {
    const markup = renderToStaticMarkup(
      <SearchLocationPicker
        highlightedValue="nearby"
        listId="where-list"
        locationError={null}
        onHighlight={vi.fn()}
        onSelectNearby={vi.fn()}
        onSelectOption={vi.fn()}
        options={getLocationOptions("")}
        query=""
      />,
    );

    expect(markup).toContain("Suggested destinations");
    expect(markup).toContain("Lahore, Pakistan");
    expect(markup).toContain("Explore student hostels");
    expect(markup).toContain("size-10");
    expect(markup).toContain('role="listbox"');
    expect(markup).toContain('role="option"');
  });

  it("lists Pakistani cities with their student areas, and filters them as you type", () => {
    const all = renderToStaticMarkup(
      <SearchLocationPicker
        highlightedValue="nearby"
        listId="where-list"
        locationError={null}
        onHighlight={vi.fn()}
        onSelectNearby={vi.fn()}
        onSelectOption={vi.fn()}
        options={getLocationOptions("")}
        query=""
      />,
    );
    for (const place of [
      "Gulberg, Lahore",
      "Canal Road, Lahore",
      "G-9, Islamabad",
      "H-12, Islamabad",
      "Gulshan, Karachi",
      "DHA, Karachi",
      "Multan, Pakistan",
      "Faisalabad, Pakistan",
      "Peshawar, Pakistan",
      "Rawalpindi, Pakistan",
      "Bahawalpur, Pakistan",
      "Quetta, Pakistan",
    ]) {
      expect(all).toContain(place);
    }

    const filtered = renderToStaticMarkup(
      <SearchLocationPicker
        highlightedValue="nearby"
        listId="where-list"
        locationError={null}
        onHighlight={vi.fn()}
        onSelectNearby={vi.fn()}
        onSelectOption={vi.fn()}
        options={getLocationOptions("gul")}
        query="gul"
      />,
    );
    expect(filtered).toContain("Gulberg, Lahore");
    expect(filtered).toContain("Gulshan, Karachi");
    expect(filtered).not.toContain("Quetta");

    const none = renderToStaticMarkup(
      <SearchLocationPicker
        highlightedValue="nearby"
        listId="where-list"
        locationError={null}
        onHighlight={vi.fn()}
        onSelectNearby={vi.fn()}
        onSelectOption={vi.fn()}
        options={getLocationOptions("zzz")}
        query="zzz"
      />,
    );
    expect(none).toContain("No suggested city matches");
  });

  it("keeps the search icon outside the student control highlight", () => {
    const markup = renderToStaticMarkup(
      <HostelSearchBar onSearch={vi.fn()} />,
    );
    const forms = markup.match(
      /<form class="[^"]*grid-cols-3[^"]*p-1[^"]*"[^>]*role="search"/g,
    );
    const guestGroups = markup.match(
      /<div aria-label="Students and search" class="([^"]*)" role="group">/g,
    );
    const searchButtons = markup.match(
      /<button aria-label="Search hostels" class="([^"]*)" type="submit">/g,
    );
    const guestButtons = markup.match(
      /<button aria-expanded="(?:true|false)" class="flex min-h-14 min-w-0 flex-1[^"]*"[^>]*type="button">[\s\S]*?<\/button>/g,
    );

    expect(forms).toHaveLength(1);
    expect(guestGroups).toHaveLength(1);
    expect(guestGroups?.every((group) =>
      !group.includes("hover:bg-[#f2f2f2]"),
    )).toBe(true);
    expect(guestButtons).toHaveLength(1);
    expect(
      guestButtons?.every((button) =>
        button.includes("hover:bg-surface-muted") &&
        button.includes("Students") &&
        button.includes("student"),
      ),
    ).toBe(true);
    expect(searchButtons).toHaveLength(1);
    expect(searchButtons?.every((button) =>
      !button.includes("bg-[#f2f2f2]"),
    )).toBe(true);
    expect(markup.split("peer-hover/where:before:opacity-0").length - 1).toBe(1);
    expect(markup.split("peer-hover/move-in:before:opacity-0").length - 1).toBe(1);
  });

  it("uses semantic danger styling for destination and nearby-location errors", () => {
    const destinationError = renderToStaticMarkup(
      <SearchPillPanelContent
        {...panelProps}
        activePanel="where"
        locationError="Location unavailable."
        locationStatus="error"
      />,
    );
    const nearbyError = renderToStaticMarkup(
      <SearchPillPanelContent
        {...panelProps}
        activePanel="date"
        destination="Nearby"
        locationError="Location unavailable."
        locationStatus="error"
      />,
    );

    expect(destinationError).toContain("bg-warn-soft");
    expect(destinationError).toContain("text-danger");
    expect(nearbyError).toContain("text-danger");
    expect(destinationError).not.toMatch(/text-\[#(?:9b2c18|a12622)\]/);
    expect(nearbyError).not.toMatch(/text-\[#(?:9b2c18|a12622)\]/);
  });

  it("uses Tailwind utilities for responsive layout, focus, and motion states", () => {
    const markup = renderToStaticMarkup(
      <HostelSearchBar onSearch={vi.fn()} />,
    );

    expect(markup).toContain("grid-cols-3");
    expect(markup).toContain("motion-reduce:hover:transform-none!");
    expect(markup).toContain("focus-visible:outline-2!");
  });

  it("offers exact dates and flexible month selection without unsupported stay lengths", () => {
    const markup = renderToStaticMarkup(
      <SearchDatePicker onSelect={vi.fn()} selectedDate="" />,
    );

    expect(markup).toContain('role="tablist"');
    expect(markup.match(/role="tab"/g)).toHaveLength(2);
    expect(markup).toContain('tabindex="0"');
    expect(markup).toContain('tabindex="-1"');
    expect(markup).toContain('aria-controls="search-date-dates-panel"');
    expect(markup).toContain('aria-controls="search-date-flexible-panel"');
    expect(markup).toContain('id="search-date-dates-panel"');
    expect(markup).toContain('aria-labelledby="search-date-dates-tab"');
    expect(markup).toContain("Choose a date");
    expect(markup).toContain("Calendar");
    expect(markup).toContain("By month");
    expect(markup).not.toContain("Weekend");
    expect(markup).not.toContain("Week");
  });

  it("shows a one-month calendar in the mobile drawer and two months in the desktop popover", () => {
    const twoMonths = renderToStaticMarkup(
      <SearchDatePicker onSelect={vi.fn()} selectedDate="" />,
    );
    const oneMonth = renderToStaticMarkup(
      <SearchDatePicker months={1} onSelect={vi.fn()} selectedDate="" />,
    );

    expect(twoMonths.match(/role="grid"/g)).toHaveLength(2);
    expect(oneMonth.match(/role="grid"/g)).toHaveLength(1);
  });

  it("marks the selected move-in day as a pressed button", () => {
    const now = new Date();
    const key = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}-${String(now.getDate()).padStart(2, "0")}`;
    const markup = renderToStaticMarkup(
      <SearchDatePicker onSelect={vi.fn()} selectedDate={key} />,
    );

    expect(markup).toContain('aria-pressed="true"');
  });

  it("opens the panels inline, with dialog semantics, inside the mobile drawer", () => {
    const markup = renderToStaticMarkup(
      <SearchPillPanels
        {...panelProps}
        activePanel="students"
        anchorRef={{ current: null }}
        inDialog
        onClose={vi.fn()}
      />,
    );

    expect(markup).toContain('role="dialog"');
    expect(markup).toContain('aria-label="Choose students"');
    expect(markup).toContain("Decrease students");
    expect(markup).toContain("Increase students");
  });

  it("renders nothing for closed desktop panels and the open one inside the form", () => {
    const closed = renderToStaticMarkup(
      <SearchPillPanels
        {...panelProps}
        activePanel={null}
        anchorRef={{ current: null }}
        inDialog={false}
        onClose={vi.fn()}
      />,
    );
    const open = renderToStaticMarkup(
      <SearchPillPanels
        {...panelProps}
        activePanel="students"
        anchorRef={{ current: null }}
        inDialog={false}
        onClose={vi.fn()}
      />,
    );

    expect(closed).toBe("");
    expect(open).toContain('aria-label="Choose students"');
    expect(open).toContain("Done");
  });
});

describe("getLocationOptions", () => {
  it("groups each city with its areas and keeps cities that only have listings", () => {
    const options = getLocationOptions("", ["Sialkot", "lahore"]);
    const labels = options.map((option) => option.label);

    expect(labels.slice(0, 3)).toEqual([
      "Lahore",
      "Lahore – Gulberg",
      "Lahore – Canal Road",
    ]);
    expect(labels).toContain("Sialkot");
    expect(labels.filter((label) => label.toLowerCase() === "lahore")).toHaveLength(1);
  });

  it("keeps a city and all its areas when the city is typed", () => {
    const labels = getLocationOptions("islamabad").map((option) => option.label);

    expect(labels).toContain("Islamabad");
    expect(labels).toContain("Islamabad – G-9");
    expect(labels).toContain("Islamabad – H-12");
    expect(labels).not.toContain("Lahore");
  });
});
