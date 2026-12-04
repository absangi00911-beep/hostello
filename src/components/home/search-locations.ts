// Path: src/components/home/search-locations.ts
//
// The cities and student areas offered by the "Where" combobox. Pure data and functions (no
// React) so the search bar and its keyboard handling build the same list.
//
// City names must match the `city` stored on listings exactly (they come from CITIES in
// @hostello/shared): the server filters `city` by equality. An area is matched by the server
// with case-insensitive containment, so "Gulberg" also finds "Gulberg III" and "Gulshan"
// finds "Gulshan-e-Iqbal". Areas here are neighbourhoods around universities, drawn from
// UNIVERSITIES in @hostello/shared plus the common student areas of each city.

export interface CityAreas {
  city: string;
  areas: readonly string[];
}

export const PAKISTAN_LOCATIONS: readonly CityAreas[] = [
  {
    city: "Lahore",
    areas: ["Gulberg", "Canal Road", "DHA", "Johar Town", "Faisal Town", "Jail Road"],
  },
  { city: "Islamabad", areas: ["G-9", "H-12", "F-8", "H-10", "H-7", "E-9"] },
  { city: "Karachi", areas: ["Gulshan", "DHA", "University Road", "Stadium Road"] },
  { city: "Multan", areas: [] },
  { city: "Faisalabad", areas: [] },
  { city: "Peshawar", areas: [] },
  { city: "Rawalpindi", areas: [] },
  { city: "Bahawalpur", areas: [] },
  { city: "Quetta", areas: [] },
];

/** One selectable row in the Where list. `value` is unique and is what the list tracks. */
export interface LocationOption {
  kind: "city" | "area";
  city: string;
  /** Present for `kind: "area"`. */
  area?: string;
  value: string;
  /** What the Where field shows once the option is chosen, e.g. "Lahore – Gulberg". */
  label: string;
}

export const NEARBY_OPTION_VALUE = "nearby";

/** "Lahore – Gulberg", or just "Lahore" when there is no area. */
export function formatLocationLabel(city: string, area?: string): string {
  return area ? `${city} – ${area}` : city;
}

function cityOption(city: string): LocationOption {
  return { kind: "city", city, value: `city:${city}`, label: city };
}

function areaOption(city: string, area: string): LocationOption {
  return {
    kind: "area",
    city,
    area,
    value: `area:${city}|${area}`,
    label: formatLocationLabel(city, area),
  };
}

/**
 * Every option for a query, grouped city by city (the city row, then its areas).
 *
 * `extraCities` are cities that have listings but are not in the built-in list; they are
 * appended as city-only rows so the combobox never hides a city that has stays. An empty
 * query lists everything; otherwise a row stays when its label contains the query, so
 * typing "lahore" keeps Lahore and all its areas, and "gul" keeps Gulberg and Gulshan.
 */
export function getLocationOptions(
  query: string,
  extraCities: readonly string[] = [],
): LocationOption[] {
  const known = new Set(
    PAKISTAN_LOCATIONS.map(({ city }) => city.toLocaleLowerCase()),
  );
  const groups: CityAreas[] = [
    ...PAKISTAN_LOCATIONS,
    ...extraCities
      .filter((city) => {
        const key = city.trim().toLocaleLowerCase();
        if (!key || known.has(key)) return false;
        known.add(key);
        return true;
      })
      .map((city) => ({ city: city.trim(), areas: [] as readonly string[] })),
  ];

  const needle = query.trim().toLocaleLowerCase();
  const options = groups.flatMap(({ city, areas }) => [
    cityOption(city),
    ...areas.map((area) => areaOption(city, area)),
  ]);
  if (!needle) return options;
  return options.filter((option) =>
    option.label.toLocaleLowerCase().includes(needle),
  );
}

/** Finds an option by its `value`, for turning a highlighted row back into a choice. */
export function findLocationOption(
  options: readonly LocationOption[],
  value: string,
): LocationOption | undefined {
  return options.find((option) => option.value === value);
}
