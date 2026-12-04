"use client";

import Link from "next/link";
import { Bell } from "@/components/icons/HostelloIcons";
import { Search } from "lucide-react";
import {
  formatUnreadCount,
  useUnreadNotificationCount,
} from "@/components/notifications/useUnreadNotificationCount";

const buttonLike =
  "relative grid size-11 place-items-center rounded-full border border-line bg-surface text-ink no-underline hover:bg-surface-muted focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand";

/**
 * Search and notifications for phones, where the site header is hidden to give
 * the page its full height. Tablets and desktops get these from the header.
 */
export function StudentPageActions() {
  const unread = useUnreadNotificationCount(true);

  return (
    <div className="flex items-center gap-2 min-[721px]:hidden">
      <Link aria-label="Search hostels" className={buttonLike} href="/search">
        <Search aria-hidden="true" size={19} />
      </Link>
      <Link
        aria-label={unread > 0 ? `Notifications, ${unread} unread` : "Notifications"}
        className={buttonLike}
        href="/notifications"
      >
        <Bell aria-hidden="true" size={20} />
        {unread > 0 ? (
          <span
            aria-hidden="true"
            className="absolute -top-1 -right-1 grid h-5 min-w-5 place-items-center rounded-full bg-brand px-1 text-meta font-bold text-white tabular-nums"
          >
            {formatUnreadCount(unread)}
          </span>
        ) : null}
      </Link>
    </div>
  );
}
