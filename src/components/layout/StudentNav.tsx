"use client";

import Link from "next/link";
import { useUnreadNotificationCount } from "@/components/notifications/useUnreadNotificationCount";
import { formatUnreadCount } from "@/components/notifications/useUnreadNotificationCount";
import {
  studentNavigationGroups,
  type StudentNavId,
} from "@/lib/student-navigation";

const focusRing =
  "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand";

/**
 * Navigation for the signed-in student area on tablets and desktops.
 *
 * From 721px it is a narrow rail with the icon above its label; from 1024px it
 * widens into a labelled sidebar with group headings. Phones use the bottom tab
 * bar instead, so this is hidden there. It stays in view while the page scrolls.
 */
export function StudentNav({ active }: { active: StudentNavId }) {
  const unread = useUnreadNotificationCount(true);

  return (
    <nav
      aria-label="Account sections"
      className="max-[720px]:hidden min-[721px]:sticky min-[721px]:top-24 min-[721px]:self-start"
    >
      <div className="grid gap-3 lg:gap-6">
        {studentNavigationGroups.map((group, groupIndex) => (
          <div
            className={`grid gap-1 ${groupIndex > 0 ? "border-t border-line pt-3 lg:border-0 lg:pt-0" : ""}`}
            key={group.label ?? "primary"}
          >
            {group.label ? (
              <p className="m-0 hidden px-3 pb-1 text-meta font-semibold tracking-[0.04em] text-muted uppercase lg:block">
                {group.label}
              </p>
            ) : null}
            <ul className="m-0 grid list-none gap-1 p-0">
              {group.items.map(({ id, label, href, icon: Icon }) => {
                const isActive = id === active;
                const badge = id === "notifications" && unread > 0 ? unread : 0;
                return (
                  <li key={id}>
                    <Link
                      aria-current={isActive ? "page" : undefined}
                      className={`relative flex min-h-14 flex-col items-center justify-center gap-1 rounded-lg px-1 py-2 text-center text-meta leading-tight font-semibold no-underline transition-colors motion-reduce:transition-none lg:min-h-11 lg:flex-row lg:justify-start lg:gap-3 lg:px-3 lg:py-0 lg:text-left lg:text-label ${focusRing} ${
                        isActive
                          ? "bg-brand-soft text-brand-dark"
                          : "text-muted hover:bg-surface-muted hover:text-ink"
                      }`}
                      href={href}
                    >
                      <Icon
                        aria-hidden="true"
                        className="flex-none"
                        size={20}
                        strokeWidth={1.8}
                      />
                      <span className="min-w-0">{label}</span>
                      {badge > 0 ? (
                        <span
                          className="absolute top-1.5 right-2 grid h-5 min-w-5 place-items-center rounded-full bg-brand px-1 text-meta font-bold text-white tabular-nums lg:static lg:ml-auto"
                        >
                          {formatUnreadCount(badge)}
                          <span className="sr-only"> unread</span>
                        </span>
                      ) : null}
                    </Link>
                  </li>
                );
              })}
            </ul>
          </div>
        ))}
      </div>
    </nav>
  );
}
