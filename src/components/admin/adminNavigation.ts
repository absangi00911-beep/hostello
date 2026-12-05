import type { WorkspaceNavigationItem } from "@/components/layout/WorkspaceShell";

export const ADMIN_WORKSPACE_NAVIGATION = [
  { href: "/admin", label: "Overview" },
  { href: "/admin/users", label: "Users" },
  { href: "/admin/listings", label: "Listing review" },
  { href: "/admin/bookings", label: "Bookings" },
  { href: "/admin/follow-ups", label: "Follow-ups" },
  { href: "/admin/verifications", label: "Student verification" },
  { href: "/admin/roommate-reports", label: "Roommate reports" },
  { href: "/admin/reviews", label: "Reviews" },
  { href: "/admin/payouts", label: "Payouts" },
  { href: "/admin/refunds", label: "Refunds" },
  { href: "/admin/payment-events", label: "Payment events" },
  { href: "/admin/search-sync", label: "Search index" },
  { href: "/admin/audit-log", label: "Audit log" },
  { href: "/admin/admins", label: "Admin team" },
] as const satisfies readonly WorkspaceNavigationItem[];
