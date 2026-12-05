import {
  BedDouble,
  CalendarCheck,
  CreditCard,
  Flag,
  LifeBuoy,
  ScrollText,
  LayoutDashboard,
  Search,
  Users,
  ShieldCheck,
  UserCog,
  Star,
  Undo2,
  Wallet,
  type LucideIcon,
} from "lucide-react";

export interface AdminNavMeta {
  href: string;
  label: string;
  /** Short label for the phone tab bar, where width is scarce. */
  short: string;
  icon: LucideIcon;
}

export interface AdminNavGroup {
  label: string;
  items: readonly AdminNavMeta[];
}

/** Labels match ADMIN_WORKSPACE_NAVIGATION; this adds grouping and icons for the new shell. */
export const ADMIN_NAV_GROUPS: readonly AdminNavGroup[] = [
  {
    label: "Overview",
    items: [{ href: "/admin", label: "Overview", short: "Home", icon: LayoutDashboard }],
  },
  {
    label: "People",
    items: [{ href: "/admin/users", label: "Users", short: "Users", icon: Users }],
  },
  {
    label: "Moderation",
    items: [
      { href: "/admin/listings", label: "Listing review", short: "Listings", icon: BedDouble },
      { href: "/admin/verifications", label: "Student verification", short: "Verify", icon: ShieldCheck },
      { href: "/admin/roommate-reports", label: "Roommate reports", short: "Reports", icon: Flag },
      { href: "/admin/reviews", label: "Reviews", short: "Reviews", icon: Star },
    ],
  },
  {
    label: "Operations",
    items: [
      { href: "/admin/bookings", label: "Bookings", short: "Bookings", icon: CalendarCheck },
      { href: "/admin/follow-ups", label: "Follow-ups", short: "Follow-up", icon: LifeBuoy },
    ],
  },
  {
    label: "Money",
    items: [
      { href: "/admin/payouts", label: "Payouts", short: "Payouts", icon: Wallet },
      { href: "/admin/refunds", label: "Refunds", short: "Refunds", icon: Undo2 },
      { href: "/admin/payment-events", label: "Payment events", short: "Events", icon: CreditCard },
    ],
  },
  {
    label: "System",
    items: [
      { href: "/admin/search-sync", label: "Search index", short: "Search", icon: Search },
      { href: "/admin/audit-log", label: "Audit log", short: "Audit", icon: ScrollText },
      { href: "/admin/admins", label: "Admin team", short: "Team", icon: UserCog },
    ],
  },
];

/** The four destinations pinned to the phone tab bar; everything else lives under "More". */
export const ADMIN_TAB_HREFS = [
  "/admin",
  "/admin/listings",
  "/admin/bookings",
  "/admin/payouts",
] as const;
