import Link from "next/link";
import type { ReactNode } from "react";
import { ChevronDown } from "@/components/icons/HostelloIcons";

export interface WorkspaceNavigationItem {
  href: string;
  label: string;
}

interface WorkspaceShellProps {
  header: ReactNode;
  navigation: readonly WorkspaceNavigationItem[];
  activeHref: string;
  children: ReactNode;
}

const focusRing =
  "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand";

function NavLinks({
  navigation,
  activeHref,
  className,
}: {
  navigation: readonly WorkspaceNavigationItem[];
  activeHref: string;
  className: string;
}) {
  return (
    <ul className={`m-0 list-none p-0 ${className}`}>
      {navigation.map((item) => {
        const isActive = item.href === activeHref;

        return (
          <li key={item.href}>
            <Link
              href={item.href}
              aria-current={isActive ? "page" : undefined}
              className={`flex min-h-11 items-center rounded-md px-3 text-label font-semibold no-underline transition-colors ${focusRing} ${
                isActive
                  ? "bg-brand-soft text-brand-dark"
                  : "text-muted hover:bg-surface-muted hover:text-ink"
              }`}
            >
              {item.label}
            </Link>
          </li>
        );
      })}
    </ul>
  );
}

/**
 * Owner and admin pages share this frame. It uses the same width and gutters
 * as the page headers so the content lines up with the logo and account menu,
 * and every page renders into one column instead of choosing its own width.
 *
 * Below `lg` the destinations collapse into a single native disclosure that
 * names the current page, so navigation stays visible and keyboard operable
 * without taking a screenful of buttons or relying on a clipped scroll strip.
 */
export function WorkspaceShell({
  header,
  navigation,
  activeHref,
  children,
}: WorkspaceShellProps) {
  const current = navigation.find((item) => item.href === activeHref);

  return (
    <div className="min-h-dvh bg-canvas text-ink">
      {header}
      <div className="mx-auto grid w-[min(1920px,calc(100%-var(--page-gutter-mobile)))] gap-2 py-4 md:w-[min(1920px,calc(100%-var(--page-gutter-total)))] md:py-6 lg:grid-cols-[15rem_minmax(0,1fr)] lg:gap-10 lg:py-8">
        <nav
          aria-label="Workspace navigation"
          className="min-w-0 lg:sticky lg:top-24 lg:h-[calc(100dvh-7rem)] lg:overflow-y-auto"
        >
          <details className="group rounded-lg border border-line bg-surface lg:hidden">
            <summary
              className={`flex min-h-11 cursor-pointer list-none items-center justify-between gap-3 rounded-lg px-3 text-label font-semibold text-ink [&::-webkit-details-marker]:hidden ${focusRing}`}
            >
              <span className="min-w-0 truncate">
                <span className="font-normal text-muted">Menu: </span>
                {current?.label ?? "Workspace"}
              </span>
              <ChevronDown
                aria-hidden="true"
                className="size-4 flex-none text-muted transition-transform group-open:rotate-180 motion-reduce:transition-none"
              />
            </summary>
            <div className="border-t border-line p-2">
              <NavLinks
                activeHref={activeHref}
                className="grid gap-1"
                navigation={navigation}
              />
            </div>
          </details>
          <NavLinks
            activeHref={activeHref}
            className="hidden gap-1 lg:grid"
            navigation={navigation}
          />
        </nav>
        <div className="min-w-0">{children}</div>
      </div>
    </div>
  );
}
