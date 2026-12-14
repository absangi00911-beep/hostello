"use client";

import { MapPin } from "@/components/icons/HostelloIcons";
import {
  Command,
  CommandItem,
  CommandList,
} from "@/components/ui/command";
import {
  NEARBY_OPTION_VALUE,
  type LocationOption,
} from "./search-locations";

interface SearchLocationPickerProps {
  /** What is typed in the Where field; only used for the "no match" message. */
  query: string;
  /** The rows to offer, already filtered by the query (see getLocationOptions). */
  options: readonly LocationOption[];
  /** The `value` of the highlighted row. The Where input drives it with the arrow keys. */
  highlightedValue: string;
  onHighlight: (value: string) => void;
  /** id of the element the Where input points its `aria-controls` at. */
  listId: string;
  locationError: string | null;
  onSelectOption: (option: LocationOption) => void;
  onSelectNearby: () => void;
}

const iconClassName =
  "grid size-10 shrink-0 place-items-center rounded-lg bg-brand-soft text-brand";

/**
 * The Where suggestions: a shadcn Command list (an ARIA listbox). It has no input of its
 * own, because the search pill's Where field is the combobox input; the parent filters the
 * rows and moves the highlight with the arrow keys, so the list runs in controlled mode
 * with filtering switched off.
 */
export function SearchLocationPicker({
  query,
  options,
  highlightedValue,
  onHighlight,
  listId,
  locationError,
  onSelectOption,
  onSelectNearby,
}: SearchLocationPickerProps) {
  return (
    <div className="space-y-3">
      {locationError && (
        <p className="m-0 rounded-lg bg-warn-soft px-3 py-2 text-label text-danger" role="alert">
          {locationError}
        </p>
      )}
      <p className="m-0 px-1 text-label font-semibold text-muted">
        Suggested destinations
      </p>
      <div id={listId}>
        <Command
          className="overflow-visible bg-transparent"
          label="Suggested destinations"
          loop
          onValueChange={onHighlight}
          shouldFilter={false}
          value={highlightedValue}
        >
          <CommandList className="max-h-[min(50dvh,360px)]">
            <CommandItem
              aria-label="Nearby"
              onSelect={onSelectNearby}
              value={NEARBY_OPTION_VALUE}
            >
              <span className={iconClassName}>
                <MapPin aria-hidden="true" size={18} />
              </span>
              <span>
                <span className="block text-label font-semibold text-ink">Nearby</span>
                <span className="mt-0.5 block text-meta text-muted">
                  Search within 25 km of your location
                </span>
              </span>
            </CommandItem>
            {options.map((option) => (
              <CommandItem
                key={option.value}
                onSelect={() => onSelectOption(option)}
                value={option.value}
              >
                <span className={iconClassName}>
                  <MapPin aria-hidden="true" size={18} />
                </span>
                <span>
                  <span className="block text-label font-semibold text-ink">
                    {option.kind === "area"
                      ? `${option.area}, ${option.city}`
                      : `${option.city}, Pakistan`}
                  </span>
                  <span className="mt-0.5 block text-meta text-muted">
                    {option.kind === "area"
                      ? "Student area"
                      : "Explore student hostels"}
                  </span>
                </span>
              </CommandItem>
            ))}
          </CommandList>
        </Command>
        {options.length === 0 && (
          <p className="m-0 px-3 py-2 text-label text-muted">
            No suggested city matches. You can still search for "{query}".
          </p>
        )}
      </div>
    </div>
  );
}
