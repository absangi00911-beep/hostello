import {
  BellRing,
  Compass,
  Heart,
  Home,
  Message,
  Money,
  Star,
  Bell,
  Calendar,
  Settings,
  type HostelloIcon,
} from "@/components/icons/HostelloIcons";
import type { ProductNavigationTabId } from "@/lib/product-navigation";

/**
 * Every destination in the signed-in student area, in display order.
 *
 * The desktop sidebar and the tablet rail show all of them. Phones get the
 * five-tab bottom bar from `product-navigation.ts`; each destination here
 * says which of those tabs it belongs to (`tab`) so the right tab stays lit
 * on pages the bar has no button for, such as Alerts or Settings.
 */
export type StudentNavId =
  | "overview"
  | "explore"
  | "trips"
  | "wishlists"
  | "alerts"
  | "price-alerts"
  | "reviews"
  | "messages"
  | "notifications"
  | "settings";

export interface StudentNavItem {
  id: StudentNavId;
  label: string;
  href: string;
  icon: HostelloIcon;
  tab: ProductNavigationTabId;
}

export interface StudentNavGroup {
  /** Heading shown in the desktop sidebar. Omitted for the first group. */
  label: string | null;
  items: readonly StudentNavItem[];
}

export const studentNavigationGroups: readonly StudentNavGroup[] = [
  {
    label: null,
    items: [
      { id: "overview", label: "Overview", href: "/student", icon: Home, tab: "account" },
      { id: "explore", label: "Explore", href: "/", icon: Compass, tab: "explore" },
    ],
  },
  {
    label: "My stays",
    items: [
      { id: "trips", label: "Bookings", href: "/trips", icon: Calendar, tab: "trips" },
      { id: "wishlists", label: "Wishlists", href: "/wishlists", icon: Heart, tab: "wishlists" },
      {
        id: "alerts",
        label: "Alerts",
        href: "/student/availability-alerts",
        icon: BellRing,
        tab: "account",
      },
      {
        id: "price-alerts",
        label: "Price alerts",
        href: "/student/price-alerts",
        icon: Money,
        tab: "account",
      },
      {
        id: "reviews",
        label: "Reviews",
        href: "/student/reviews",
        icon: Star,
        tab: "account",
      },
    ],
  },
  {
    label: "Inbox",
    items: [
      { id: "messages", label: "Messages", href: "/messages", icon: Message, tab: "messages" },
      {
        id: "notifications",
        label: "Notifications",
        href: "/notifications",
        icon: Bell,
        tab: "account",
      },
    ],
  },
  {
    label: "Account",
    items: [{ id: "settings", label: "Settings", href: "/profile", icon: Settings, tab: "account" }],
  },
];

export const studentNavigationItems: readonly StudentNavItem[] =
  studentNavigationGroups.flatMap((group) => group.items);

export function studentTabFor(id: StudentNavId): ProductNavigationTabId {
  return studentNavigationItems.find((item) => item.id === id)?.tab ?? "account";
}
