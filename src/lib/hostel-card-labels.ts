export type HostelGender = "MALE" | "FEMALE" | "MIXED";

/**
 * Short who-it-is-for label for a listing card badge. The hostel page says "Women’s hostel",
 * which is too long for a badge on a phone-width card; "Women only" also matches the
 * "Women-only" tab on the home page.
 */
export function hostelGenderBadgeLabel(gender: HostelGender): string {
  switch (gender) {
    case "FEMALE":
      return "Women only";
    case "MALE":
      return "Men only";
    default:
      return "All genders";
  }
}

/**
 * What a listing card's price covers. `Hostel.pricePerMonth` is the lowest per-bed monthly
 * price across the hostel's room types (the owner form sets it that way), so the card reads
 * "From PKR 15,000" with this line under it.
 */
export const HOSTEL_PRICE_UNIT_LABEL = "per bed / month";
