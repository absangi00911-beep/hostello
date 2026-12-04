import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { auth } from "@/lib/auth/config";
import { buildSearchMetadata } from "@/lib/search-metadata";
import type { BrowseAccountUser } from "@/components/auth/BrowseAccountMenu";
import { AMENITIES } from "@hostello/shared";
import SearchPageClient from "./SearchPageClient";
import { loadInitialHostelSearch } from "./load-initial-hostel-search";
import { isNearbyCoordinates, type NearbyCoordinates } from "@/lib/nearby-search";

type SearchPageSearchParams = Promise<{
  city?: string | string[];
  area?: string | string[];
  q?: string | string[];
  nearby?: string | string[];
  latitude?: string | string[];
  longitude?: string | string[];
  checkIn?: string | string[];
  checkOut?: string | string[];
  moveInDate?: string | string[];
  guests?: string | string[];
  gender?: string | string[];
  minPrice?: string | string[];
  maxPrice?: string | string[];
  amenities?: string | string[];
  verified?: string | string[];
  sort?: string | string[];
  page?: string | string[];
}>;

export async function generateMetadata({
  searchParams,
}: {
  searchParams: SearchPageSearchParams;
}): Promise<Metadata> {
  return buildSearchMetadata(await searchParams);
}

export default async function SearchPage({
  searchParams,
}: {
  searchParams: SearchPageSearchParams;
}) {
  const [params, session] = await Promise.all([searchParams, auth()]);
  if (session?.user.role === "OWNER") redirect("/owner");
  if (session?.user.role === "ADMIN") redirect("/admin");

  const firstString = (value: string | string[] | undefined) =>
    typeof value === "string" ? value : "";
  const query = firstString(params.q).trim().slice(0, 200);
  const city = firstString(params.city).trim();
  // An area only narrows a city, so it is dropped when there is no city (or for Nearby).
  const area = city ? firstString(params.area).trim().slice(0, 100) : "";
  const nearby = params.nearby === "true";
  const latitudeValue = firstString(params.latitude);
  const longitudeValue = firstString(params.longitude);
  const latitude = latitudeValue ? Number(latitudeValue) : NaN;
  const longitude = longitudeValue ? Number(longitudeValue) : NaN;
  const initialNearbyCoordinates: NearbyCoordinates | null =
    isNearbyCoordinates({ latitude, longitude })
      ? { latitude, longitude }
      : null;
  const explicitCheckIn = firstString(params.checkIn);
  const dateValue = explicitCheckIn || firstString(params.moveInDate);
  const parsedDate =
    typeof dateValue === "string" && /^\d{4}-\d{2}-\d{2}$/.test(dateValue)
      ? new Date(`${dateValue}T00:00:00.000Z`)
      : null;
  const parsedCheckIn =
    parsedDate && !Number.isNaN(parsedDate.getTime()) &&
    parsedDate.toISOString().slice(0, 10) === dateValue
      ? dateValue
      : "";
  const checkOutValue = firstString(params.checkOut);
  const parsedCheckOut = /^\d{4}-\d{2}-\d{2}$/.test(checkOutValue)
    ? new Date(`${checkOutValue}T00:00:00.000Z`)
    : null;
  const checkOut =
    parsedCheckIn &&
    parsedCheckOut &&
    !Number.isNaN(parsedCheckOut.getTime()) &&
    parsedCheckOut.toISOString().slice(0, 10) === checkOutValue &&
    checkOutValue > parsedCheckIn
      ? checkOutValue
      : "";
  const moveInDate = explicitCheckIn && !checkOut ? "" : parsedCheckIn;
  const guests =
    /^[1-8]$/.test(firstString(params.guests))
      ? Number(firstString(params.guests))
      : 1;
  const genderValue = firstString(params.gender);
  const gender =
    genderValue === "MALE" || genderValue === "FEMALE" || genderValue === "MIXED"
      ? genderValue
      : "";
  const parsePrice = (value: string | string[] | undefined) => {
    const raw = firstString(value);
    if (!raw || !/^\d{1,8}$/.test(raw)) return "";
    const price = Number(raw);
    return Number.isSafeInteger(price) ? String(price) : "";
  };
  const minPrice = parsePrice(params.minPrice);
  const maxPrice = parsePrice(params.maxPrice);
  const validPriceRange =
    !minPrice || !maxPrice || Number(minPrice) <= Number(maxPrice);
  const amenitiesValues = Array.isArray(params.amenities)
    ? params.amenities
    : params.amenities
      ? [params.amenities]
      : [];
  const amenities = [...new Set(amenitiesValues)].filter((value) =>
    AMENITIES.some((amenity) => amenity.id === value),
  );
  const sortValue = firstString(params.sort);
  const sort =
    sortValue === "rating" ||
    sortValue === "price_asc" ||
    sortValue === "price_desc" ||
    sortValue === "newest"
      ? sortValue
      : "newest";
  const pageValue = firstString(params.page);
  const page =
    /^\d{1,6}$/.test(pageValue) && Number(pageValue) > 0
      ? Number(pageValue)
      : 1;
  const accountUser: BrowseAccountUser | null = session?.user
    ? {
        name: session.user.name,
        email: session.user.email,
        avatar: session.user.image,
        role: session.user.role,
      }
    : null;

  const initialFilters = {
    gender,
    minPrice: validPriceRange ? minPrice : "",
    maxPrice: validPriceRange ? maxPrice : "",
    amenities,
    verified: firstString(params.verified) === "true",
    sort,
  } as const;

  // The first results, rendered on the server so they are in the HTML. This is exactly the
  // search the client would otherwise request on load (same fields, same builder).
  const initialResults = await loadInitialHostelSearch({
    query,
    city,
    area,
    moveInDate,
    checkOutDate: checkOut,
    guests: String(guests),
    nearby,
    filters: initialFilters,
    page,
    initialNearbyCoordinates,
  });

  return (
    <SearchPageClient
      accountUser={accountUser}
      initialQuery={query}
      initialCity={city}
      initialArea={area}
      initialNearby={nearby}
      initialNearbyCoordinates={initialNearbyCoordinates}
      initialMoveInDate={moveInDate}
      initialCheckOut={checkOut}
      initialGuests={guests}
      initialFilters={initialFilters}
      initialPage={page}
      initialResults={initialResults}
    />
  );
}
