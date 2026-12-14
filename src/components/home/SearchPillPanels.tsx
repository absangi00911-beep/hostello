"use client";

import type { ComponentProps, RefObject } from "react";
import { motion } from "motion/react";
import { NEARBY_SEARCH_RADIUS_KM } from "@/lib/nearby-search";
import {
  Popover,
  PopoverAnchor,
  PopoverContent,
} from "@/components/ui/popover";
import { SearchDatePicker } from "./SearchDatePicker";
import { SearchLocationPicker } from "./SearchLocationPicker";
import { SearchStudentPicker } from "./SearchStudentPicker";
import type { SearchPillPanel } from "./SearchPillForm";
import type { LocationOption } from "./search-locations";

export type SearchPillLocationStatus = "idle" | "loading" | "ready" | "error";

interface SearchPillPanelContentProps {
  activePanel: SearchPillPanel;
  /** True inside the mobile drawer, where the panels are inline and the calendar is 1 month. */
  inDialog?: boolean;
  destination: string;
  locationOptions: readonly LocationOption[];
  highlightedLocation: string;
  locationListId: string;
  locationError: string | null;
  locationStatus: SearchPillLocationStatus;
  searchError: string | null;
  selectedDate: string;
  studentCount: number;
  onChooseCity: () => void;
  onDoneStudents: () => void;
  onHighlightLocation: (value: string) => void;
  onSelectOption: (option: LocationOption) => void;
  onSelectDate: (date: string) => void;
  onSelectNearby: () => void;
  onStudentCountChange: (count: number) => void;
}

interface SearchPillPanelsProps extends SearchPillPanelContentProps {
  /** The search form: popovers anchor to it and clicks inside it do not dismiss them. */
  anchorRef: RefObject<HTMLFormElement | null>;
  onClose: () => void;
}

const PANELS = ["where", "date", "students"] as const;

const PANEL_LABELS: Record<(typeof PANELS)[number], string> = {
  where: "Choose a destination",
  date: "Choose move-in date",
  students: "Choose students",
};

/** Popover placement and size per panel; the date panel is centred under the whole pill. */
const POPOVER_LAYOUT: Record<
  (typeof PANELS)[number],
  { align: "start" | "center" | "end"; className: string }
> = {
  where: {
    align: "start",
    className:
      "max-h-[min(70dvh,520px)] w-[min(340px,calc(100vw-32px))] overflow-y-auto p-3",
  },
  date: {
    align: "center",
    className:
      "max-h-[min(70dvh,640px)] w-[min(700px,calc(100vw-32px))] overflow-y-auto p-5 [@media(max-height:740px)]:w-[min(584px,calc(100vw-32px))] [@media(max-height:740px)]:p-4",
  },
  students: {
    align: "end",
    className: "w-[min(360px,calc(100vw-32px))] p-5",
  },
};

/** The content of one panel, without its popover or inline frame. */
export function SearchPillPanelContent({
  activePanel,
  inDialog = false,
  destination,
  locationOptions,
  highlightedLocation,
  locationListId,
  locationError,
  locationStatus,
  searchError,
  selectedDate,
  studentCount,
  onChooseCity,
  onDoneStudents,
  onHighlightLocation,
  onSelectOption,
  onSelectDate,
  onSelectNearby,
  onStudentCountChange,
}: SearchPillPanelContentProps) {
  const isNearby = destination.toLocaleLowerCase() === "nearby";

  if (activePanel === "where") {
    return (
      <SearchLocationPicker
        highlightedValue={highlightedLocation}
        listId={locationListId}
        locationError={locationError ?? searchError}
        onHighlight={onHighlightLocation}
        onSelectNearby={onSelectNearby}
        onSelectOption={onSelectOption}
        options={locationOptions}
        query={destination}
      />
    );
  }
  if (activePanel === "date") {
    return (
      <>
        {isNearby && locationStatus === "loading" && (
          <p className="mb-4 text-label text-muted" role="status">
            Getting your location for a {NEARBY_SEARCH_RADIUS_KM} km search...
          </p>
        )}
        {isNearby && locationStatus === "ready" && (
          <p className="mb-4 text-label text-muted" role="status">
            Using your location within {NEARBY_SEARCH_RADIUS_KM} km.
          </p>
        )}
        {isNearby && locationStatus === "error" && (
          <div className="mb-4">
            <p className="m-0 text-label text-danger" role="alert">
              {locationError}
            </p>
            <button
              className="mt-2 min-h-11 rounded-full border border-line px-3 text-label font-medium text-ink focus-visible:outline-2! focus-visible:outline-brand! btn-secondary"
              onClick={onChooseCity}
              type="button"
            >
              Choose a city
            </button>
          </div>
        )}
        <SearchDatePicker
          months={inDialog ? 1 : 2}
          onSelect={onSelectDate}
          selectedDate={selectedDate}
        />
      </>
    );
  }
  if (activePanel === "students") {
    return (
      <SearchStudentPicker
        count={studentCount}
        onChange={onStudentCountChange}
        onDone={onDoneStudents}
      />
    );
  }
  return null;
}

type MeasurableRef = NonNullable<ComponentProps<typeof PopoverAnchor>["virtualRef"]>;

/**
 * The Where, Move-in and Guests panels.
 *
 * On desktop each is a shadcn Popover anchored to the whole search pill (so the date
 * calendar can centre under it), with a scale and fade that grows from the pill. The
 * panels stay inside the form in the DOM. In the mobile drawer they open inline under the
 * fields instead, because a floating panel has no room there.
 */
export function SearchPillPanels(props: SearchPillPanelsProps) {
  const { activePanel, anchorRef, inDialog = false, onClose } = props;

  if (inDialog) {
    if (!activePanel) return null;
    return (
      <motion.div
        animate={{ opacity: 1, y: 0 }}
        aria-label={PANEL_LABELS[activePanel]}
        className="col-span-full mt-2 rounded-2xl border border-line bg-white p-4"
        initial={{ opacity: 0, y: -6 }}
        key={activePanel}
        role="dialog"
        transition={{ duration: 0.18, ease: [0.16, 1, 0.3, 1] }}
      >
        <SearchPillPanelContent {...props} />
      </motion.div>
    );
  }

  return (
    <>
      {PANELS.map((panel) => (
        <Popover
          key={panel}
          onOpenChange={(open) => {
            if (!open && activePanel === panel) onClose();
          }}
          open={activePanel === panel}
        >
          <PopoverAnchor virtualRef={anchorRef as MeasurableRef} />
          <PopoverContent
            align={POPOVER_LAYOUT[panel].align}
            aria-label={PANEL_LABELS[panel]}
            className={POPOVER_LAYOUT[panel].className}
            collisionPadding={16}
            onCloseAutoFocus={(event) => event.preventDefault()}
            onInteractOutside={(event) => {
              // A click on another field of the pill switches panels; it must not dismiss.
              if (anchorRef.current?.contains(event.target as Node)) {
                event.preventDefault();
              }
            }}
            onOpenAutoFocus={(event) => {
              // Keep the caret in the Where field so the visitor can keep typing.
              if (panel === "where") event.preventDefault();
            }}
            portalled={false}
            side="bottom"
            sideOffset={10}
          >
            <SearchPillPanelContent {...props} activePanel={panel} />
          </PopoverContent>
        </Popover>
      ))}
    </>
  );
}
