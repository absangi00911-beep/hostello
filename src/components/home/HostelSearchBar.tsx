"use client";

import { HostelloBrand } from "@/components/brand/HostelloBrand";
import { Search, X } from "@/components/icons/HostelloIcons";
import {
  useId,
  useMemo,
  useRef,
  useState,
  type FormEvent,
  type KeyboardEvent,
} from "react";
import {
  Drawer,
  DrawerClose,
  DrawerContent,
  DrawerDescription,
  DrawerHeader,
  DrawerTitle,
} from "@/components/ui/drawer";
import type { NearbyCoordinates } from "@/lib/nearby-search";
import { SearchPillForm, type SearchPillPanel } from "./SearchPillForm";
import { SearchPillPanels } from "./SearchPillPanels";
import {
  findLocationOption,
  formatLocationLabel,
  getLocationOptions,
  NEARBY_OPTION_VALUE,
  type LocationOption,
} from "./search-locations";
import { useNearbyLocation } from "./useNearbyLocation";

export interface HostelSearchFilters {
  destination: string;
  /** A neighbourhood inside `destination`, when one was picked from the Where list. */
  area?: string;
  moveInDate: string;
  guests: number;
  nearby?: NearbyCoordinates;
}

export function HostelSearchBar({
  destinationSuggestions = [],
  onSearch,
}: {
  destinationSuggestions?: string[];
  onSearch: (filters: HostelSearchFilters) => boolean | void;
}) {
  const [destination, setDestination] = useState("");
  const [moveInDate, setMoveInDate] = useState("");
  const [studentCount, setStudentCount] = useState(1);
  const [activePanel, setActivePanel] = useState<SearchPillPanel>(null);
  const {
    coordinates: nearbyCoordinates,
    error: locationError,
    requestLocation,
    reset: clearNearbySelection,
    status: locationStatus,
  } = useNearbyLocation();
  const [searchError, setSearchError] = useState<string | null>(null);
  const [mobileSearchOpen, setMobileSearchOpen] = useState(false);
  // The area picked from the Where list. It only counts while the field still shows exactly
  // the label it produced; any edit to the text drops it.
  const [selectedLocation, setSelectedLocation] = useState<{
    city: string;
    area: string;
  } | null>(null);
  const [highlightedLocation, setHighlightedLocation] =
    useState(NEARBY_OPTION_VALUE);
  const [navigatedWithKeys, setNavigatedWithKeys] = useState(false);
  const desktopFormRef = useRef<HTMLFormElement>(null);
  const dialogFormRef = useRef<HTMLFormElement>(null);
  const locationListId = useId();

  const locationOptions = useMemo(
    () =>
      selectedLocation &&
      destination === formatLocationLabel(selectedLocation.city, selectedLocation.area)
        ? getLocationOptions("", destinationSuggestions)
        : getLocationOptions(destination, destinationSuggestions),
    [destination, destinationSuggestions, selectedLocation],
  );
  const selectableValues = [
    NEARBY_OPTION_VALUE,
    ...locationOptions.map((option) => option.value),
  ];
  const activeLocation = selectableValues.includes(highlightedLocation)
    ? highlightedLocation
    : NEARBY_OPTION_VALUE;

  function selectOption(option: LocationOption) {
    clearNearbySelection();
    setDestination(option.label);
    setSelectedLocation(
      option.kind === "area" && option.area
        ? { city: option.city, area: option.area }
        : null,
    );
    if (option.kind === "city") setDestination(option.city);
    setNavigatedWithKeys(false);
    setSearchError(null);
    setActivePanel("date");
  }

  function selectNearby() {
    setDestination("Nearby");
    setSelectedLocation(null);
    setNavigatedWithKeys(false);
    setSearchError(null);
    setActivePanel("date");
    requestLocation();
  }

  function search(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSearchError(null);

    const isNearby = destination.trim().toLocaleLowerCase() === "nearby";
    if (isNearby && !nearbyCoordinates) {
      setSearchError(
        locationError ??
          (locationStatus === "loading"
            ? "Please wait while we determine your location."
            : "Select Nearby from the suggestions to allow a nearby search."),
      );
      setActivePanel(locationStatus === "error" ? "where" : "date");
      return;
    }

    const areaStillSelected =
      selectedLocation &&
      destination === formatLocationLabel(selectedLocation.city, selectedLocation.area);
    const started = onSearch({
      destination: isNearby
        ? ""
        : areaStillSelected
          ? selectedLocation.city
          : destination.trim(),
      ...(!isNearby && areaStillSelected ? { area: selectedLocation.area } : {}),
      moveInDate,
      guests: studentCount,
      ...(isNearby && nearbyCoordinates
        ? { nearby: nearbyCoordinates }
        : {}),
    });
    if (started === false) {
      setSearchError(
        "Nearby search could not be started. Please try again or choose a city.",
      );
      setActivePanel("where");
      return;
    }
    setMobileSearchOpen(false);
  }

  function handlePanelKeyDown(event: KeyboardEvent<HTMLFormElement>) {
    if (event.key === "Escape") {
      setActivePanel(null);
      return;
    }

    // The Where field is the combobox input; the arrow keys move through its list.
    const target = event.target as HTMLElement;
    if (target.getAttribute("aria-label") !== "Destination") return;
    if (event.key === "ArrowDown" || event.key === "ArrowUp") {
      event.preventDefault();
      setActivePanel("where");
      const index = selectableValues.indexOf(activeLocation);
      const step = event.key === "ArrowDown" ? 1 : -1;
      setHighlightedLocation(
        selectableValues[(index + step + selectableValues.length) % selectableValues.length],
      );
      setNavigatedWithKeys(true);
    } else if (
      event.key === "Enter" &&
      activePanel === "where" &&
      navigatedWithKeys
    ) {
      // Only after arrowing to a row: a plain Enter still searches the typed text.
      event.preventDefault();
      if (activeLocation === NEARBY_OPTION_VALUE) {
        selectNearby();
        return;
      }
      const option = findLocationOption(locationOptions, activeLocation);
      if (option) selectOption(option);
    }
  }

  function renderSearchForm(inDialog: boolean) {
    // One shared state drives both forms, so only the visible one may show panels: the
    // drawer's while it is open, the desktop pill's otherwise.
    const showsPanels = inDialog ? mobileSearchOpen : !mobileSearchOpen;
    return (
      <SearchPillForm
        activePanel={activePanel}
        destination={destination}
        formRef={inDialog ? dialogFormRef : desktopFormRef}
        inDialog={inDialog}
        locationListId={`${locationListId}-${inDialog ? "dialog" : "desktop"}`}
        moveInDate={moveInDate}
        onClearDestination={() => {
          setDestination("");
          setSelectedLocation(null);
          setNavigatedWithKeys(false);
          clearNearbySelection();
          setSearchError(null);
          setActivePanel("where");
        }}
        onDestinationChange={(value) => {
          setDestination(value);
          setSelectedLocation(null);
          setNavigatedWithKeys(false);
          clearNearbySelection();
          setSearchError(null);
          setActivePanel("where");
        }}
        onDestinationFocus={() => setActivePanel("where")}
        onKeyDown={handlePanelKeyDown}
        onSubmit={search}
        onToggleDate={() =>
          setActivePanel(activePanel === "date" ? null : "date")
        }
        onToggleStudents={() =>
          setActivePanel(activePanel === "students" ? null : "students")
        }
        studentCount={studentCount}
      >
        <SearchPillPanels
          activePanel={showsPanels ? activePanel : null}
          anchorRef={inDialog ? dialogFormRef : desktopFormRef}
          destination={destination}
          highlightedLocation={activeLocation}
          inDialog={inDialog}
          locationError={locationError}
          locationListId={`${locationListId}-${inDialog ? "dialog" : "desktop"}`}
          locationOptions={locationOptions}
          locationStatus={locationStatus}
          onChooseCity={() => {
            setDestination("");
            setActivePanel("where");
          }}
          onClose={() => setActivePanel(null)}
          onDoneStudents={() => setActivePanel(null)}
          onHighlightLocation={setHighlightedLocation}
          onSelectOption={selectOption}
          onSelectDate={(date) => {
            setMoveInDate(date);
            setSearchError(null);
            setActivePanel(null);
          }}
          onSelectNearby={selectNearby}
          onStudentCountChange={setStudentCount}
          searchError={searchError}
          selectedDate={moveInDate}
          studentCount={studentCount}
        />
      </SearchPillForm>
    );
  }

  return (
    <section
      className="w-full border-b border-line bg-surface py-[14px] [@media(max-width:720px)]:py-3 [@media(max-width:720px)]:pt-1 [@media(max-width:720px)]:pb-[10px]"
      aria-label="Search hostels"
    >
      <div className="mx-auto w-[min(1920px,calc(100%-var(--page-gutter-total)))] [@media(max-width:960px)]:w-[min(calc(100%-var(--page-gutter-tablet)),1344px)] [@media(max-width:720px)]:w-[min(calc(100%-var(--page-gutter-mobile)),600px)]! [@media(max-width:420px)]:w-[calc(100%-var(--page-gutter-mobile))]">
        {/* Phones have no site header on this page, so the brand sits above the search. */}
        <div className="hidden [@media(max-width:720px)]:block">
          <HostelloBrand
            className="inline-flex min-h-11 items-center text-brand"
            size="compact"
          />
        </div>
        <button
          aria-label="Start your search"
          className="hidden min-h-14 w-full cursor-pointer items-center justify-center gap-[11px] rounded-full border border-line bg-white px-[18px] py-3 text-body font-semibold text-ink shadow-[0_4px_14px_rgb(15_23_42/8%)] transition-[box-shadow,transform] duration-[180ms] active:scale-[0.99] focus-visible:outline-2! focus-visible:outline-brand! focus-visible:outline-offset-[3px]! [@media(max-width:720px)]:flex motion-reduce:active:transform-none!"
          onClick={() => setMobileSearchOpen(true)}
          type="button"
        >
          <Search aria-hidden="true" size={18} />
          <span>Start your search</span>
        </button>
        <Drawer
          onOpenChange={(open) => {
            setMobileSearchOpen(open);
            if (!open) setActivePanel(null);
          }}
          open={mobileSearchOpen}
        >
          <DrawerContent aria-label="Search hostels" className="text-ink">
            <div
              className="min-h-0 flex-1 overflow-y-auto px-4 pt-3 pb-[calc(24px+env(safe-area-inset-bottom))]"
              data-vaul-no-drag
            >
              <div className="mx-auto w-[min(100%,560px)]">
                <DrawerHeader className="mb-5 min-h-11">
                  <DrawerTitle>Search hostels</DrawerTitle>
                  <DrawerDescription className="sr-only">
                    Choose where, when and how many students.
                  </DrawerDescription>
                  <DrawerClose asChild>
                    <button
                      aria-label="Close search"
                      className="grid h-11 w-11 cursor-pointer place-items-center rounded-full border border-line bg-white text-ink btn-secondary"
                      type="button"
                    >
                      <X aria-hidden="true" size={20} />
                    </button>
                  </DrawerClose>
                </DrawerHeader>
                {renderSearchForm(true)}
                <p className="mt-2 text-center text-label text-muted">
                  Availability is checked only on the selected move-in date.
                </p>
              </div>
            </div>
          </DrawerContent>
        </Drawer>
        {renderSearchForm(false)}
        <p className="mt-2 text-center text-label text-muted [@media(max-width:720px)]:hidden">
          Availability is checked only on the selected move-in date.
        </p>
      </div>
    </section>
  );
}
