"use client";

import * as DropdownMenu from "@radix-ui/react-dropdown-menu";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState, type ComponentType, type ReactNode } from "react";
import {
  BrowseAccountMenu,
  type BrowseAccountUser,
} from "@/components/auth/BrowseAccountMenu";
import {
  BarChart3,
  CalendarCheck,
  CreditCard,
  Plus,
  Wallet,
} from "@/components/icons/HostelloIcons";
import { Home, Star } from "@/components/icons/HostelloIcons";
import { OWNER_WORKSPACE_NAVIGATION } from "./ownerNavigation";
import { parseBookingsPage } from "./ownerBookings";

type NavIcon = ComponentType<{
  "aria-hidden"?: boolean | "true" | "false";
  className?: string;
  size?: number;
  strokeWidth?: number;
}>;

const NAV_ICONS: Record<string, NavIcon> = {
  "/owner": Home as NavIcon,
  "/owner/bookings": CalendarCheck as NavIcon,
  "/owner/reviews": Star as NavIcon,
  "/owner/analytics": BarChart3 as NavIcon,
  "/owner/earnings": Wallet as NavIcon,
  "/owner/subscription": CreditCard as NavIcon,
};

/** Tabs pinned to the phone bottom bar; everything else lives under "More". */
const PRIMARY_TABS = [
  "/owner",
  "/owner/bookings",
  "/owner/analytics",
  "/owner/earnings",
] as const;

const focusRing =
  "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand";

/**
 * Which nav destination a pathname belongs to. Listing screens belong to the dashboard, and
 * pages that live outside /owner (such as /notifications) light nothing.
 */
export function resolveActiveHref(pathname: string | null): string | null {
  if (!pathname) return "/owner";
  if (pathname !== "/owner" && !pathname.startsWith("/owner/")) return null;
  const match = OWNER_WORKSPACE_NAVIGATION.filter(
    (item) => item.href !== "/owner",
  ).find(
    (item) => pathname === item.href || pathname.startsWith(`${item.href}/`),
  );
  return match?.href ?? "/owner";
}

/** Booking requests waiting on the owner. Fails soft: no number is better than a wrong one. */
function usePendingRequestCount(): number {
  const [count, setCount] = useState(0);
  useEffect(() => {
    const controller = new AbortController();
    void (async () => {
      try {
        const response = await fetch(
          "/api/bookings?page=1&limit=20&status=PENDING",
          { signal: controller.signal },
        );
        const payload: unknown = await response.json().catch(() => null);
        const parsed = response.ok ? parseBookingsPage(payload) : null;
        if (parsed && !controller.signal.aborted) setCount(parsed.total);
      } catch {
        /* ignore: the badge is a convenience */
      }
    })();
    return () => controller.abort();
  }, []);
  return count;
}

function CountBadge({ count }: { count: number }) {
  if (count <= 0) return null;
  return (
    <span
      className="inline-grid h-5 min-w-5 place-items-center rounded-full bg-danger px-1.5 text-meta font-bold leading-none text-white"
      data-testid="pending-count"
    >
      <span aria-hidden="true">{count > 99 ? "99+" : count}</span>
      <span className="sr-only">{`${count} waiting`}</span>
    </span>
  );
}

function SidebarLink({
  active,
  count,
  href,
  label,
}: {
  active: boolean;
  count: number;
  href: string;
  label: string;
}) {
  const Icon = NAV_ICONS[href];
  return (
    <Link
      aria-current={active ? "page" : undefined}
      className={`group relative flex min-h-11 items-center gap-3 rounded-lg px-3 text-label font-semibold no-underline transition-colors md:justify-center lg:justify-start ${focusRing} ${
        active
          ? "bg-brand-soft text-brand-dark"
          : "text-muted hover:bg-surface-muted hover:text-ink"
      }`}
      href={href}
      title={label}
    >
      {Icon ? <Icon aria-hidden="true" className="shrink-0" size={20} strokeWidth={1.9} /> : null}
      <span className="md:sr-only lg:not-sr-only">{label}</span>
      {href === "/owner/bookings" && count > 0 ? (
        <span className="ml-auto md:absolute md:right-1.5 md:top-1.5 md:ml-0 lg:static lg:ml-auto">
          <CountBadge count={count} />
        </span>
      ) : null}
    </Link>
  );
}

function BottomTab({
  active,
  count,
  href,
  label,
}: {
  active: boolean;
  count: number;
  href: string;
  label: string;
}) {
  const Icon = NAV_ICONS[href];
  return (
    <Link
      aria-current={active ? "page" : undefined}
      className={`relative flex min-h-14 min-w-0 flex-col items-center justify-center gap-1 rounded-lg text-meta font-semibold no-underline ${focusRing} ${
        active ? "text-brand-dark" : "text-muted"
      }`}
      href={href}
    >
      <span
        className={`relative grid h-7 w-12 place-items-center rounded-full transition-colors ${
          active ? "bg-brand-soft" : ""
        }`}
      >
        {Icon ? <Icon aria-hidden="true" size={20} strokeWidth={1.9} /> : null}
        {href === "/owner/bookings" && count > 0 ? (
          <span className="absolute -right-0.5 -top-1">
            <CountBadge count={count} />
          </span>
        ) : null}
      </span>
      <span className="max-w-full truncate">{label}</span>
    </Link>
  );
}

function MoreMenu({ activeHref }: { activeHref: string | null }) {
  const overflow = OWNER_WORKSPACE_NAVIGATION.filter(
    (item) => !(PRIMARY_TABS as readonly string[]).includes(item.href),
  );
  const overflowActive = overflow.some((item) => item.href === activeHref);
  return (
    // Non-modal: a modal menu marks the rest of the page aria-hidden, which strands the focusable
    // skip links (axe: aria-hidden-focus). This menu is a short list of links, so it doesn't need to trap.
    <DropdownMenu.Root modal={false}>
      <DropdownMenu.Trigger
        className={`flex min-h-14 min-w-0 cursor-pointer flex-col items-center justify-center gap-1 rounded-lg border-0 bg-transparent text-meta font-semibold ${focusRing} ${
          overflowActive ? "text-brand-dark" : "text-muted"
        }`}
      >
        <span
          className={`grid h-7 w-12 place-items-center rounded-full ${
            overflowActive ? "bg-brand-soft" : ""
          }`}
        >
          <svg aria-hidden="true" fill="currentColor" height="20" viewBox="0 0 20 20" width="20">
            <circle cx="4" cy="10" r="1.6" />
            <circle cx="10" cy="10" r="1.6" />
            <circle cx="16" cy="10" r="1.6" />
          </svg>
        </span>
        <span>More</span>
      </DropdownMenu.Trigger>
      <DropdownMenu.Portal>
        <DropdownMenu.Content
          align="end"
          className="z-[120] min-w-52 rounded-xl border border-line bg-surface p-1.5 shadow-[0_8px_24px_rgb(15_23_42/0.14)]"
          side="top"
          sideOffset={8}
        >
          {overflow.map((item) => {
            const Icon = NAV_ICONS[item.href];
            return (
              <DropdownMenu.Item asChild key={item.href}>
                <Link
                  className="flex min-h-11 items-center gap-3 rounded-lg px-3 text-label font-semibold text-ink no-underline outline-none data-[highlighted]:bg-surface-muted"
                  href={item.href}
                >
                  {Icon ? <Icon aria-hidden="true" className="text-muted" size={18} /> : null}
                  {item.label}
                </Link>
              </DropdownMenu.Item>
            );
          })}
          <DropdownMenu.Separator className="my-1 h-px bg-line" />
          <DropdownMenu.Item asChild>
            <Link
              className="flex min-h-11 items-center gap-3 rounded-lg px-3 text-label font-semibold text-brand-dark no-underline outline-none data-[highlighted]:bg-surface-muted"
              href="/owner/listings/new"
            >
              <Plus aria-hidden="true" size={18} />
              Add listing
            </Link>
          </DropdownMenu.Item>
        </DropdownMenu.Content>
      </DropdownMenu.Portal>
    </DropdownMenu.Root>
  );
}

function Wordmark({ compact }: { compact?: boolean }) {
  return (
    <Link
      aria-label="hostello home"
      className={`inline-flex items-center text-brand no-underline ${focusRing}`}
      href="/"
    >
      <span
        className={`font-[Bai_Jamjuree] font-bold leading-none tracking-[-0.02em] ${
          compact ? "text-[26px]" : "text-[30px]"
        }`}
      >
        hostello
      </span>
    </Link>
  );
}

/**
 * Frame for every owner screen.
 *
 *  - Phones (< md): slim top bar with the account menu, content in one column, and a bottom tab bar
 *    for the four screens used daily plus a "More" menu.
 *  - Tablets (md to lg): a 72px icon rail so content keeps nearly the full width.
 *  - Desktops (lg+): a 256px sidebar with labels and the live request count.
 */
export function OwnerShell({
  children,
  user,
}: {
  children: ReactNode;
  user: BrowseAccountUser;
}) {
  const pathname = usePathname();
  const activeHref = resolveActiveHref(pathname);
  const pending = usePendingRequestCount();
  const current = OWNER_WORKSPACE_NAVIGATION.find(
    (item) => item.href === activeHref,
  );
  const currentLabel =
    current?.label ??
    (pathname?.startsWith("/notifications") ? "Notifications" : "Dashboard");

  return (
    <div className="flex min-w-0 flex-1 bg-canvas text-ink">
      <aside
        className="sticky top-0 z-30 hidden h-dvh w-[4.5rem] shrink-0 flex-col border-r border-line bg-surface md:flex lg:w-64"
      >
        <div className="flex h-16 items-center justify-center px-3 lg:justify-start lg:px-5">
          <span className="lg:hidden">
            <Link
              aria-label="hostello home"
              className={`grid size-10 place-items-center rounded-lg bg-brand text-white no-underline ${focusRing}`}
              href="/"
            >
              <span className="font-[Bai_Jamjuree] text-[22px] font-bold leading-none">h</span>
            </Link>
          </span>
          <span className="hidden lg:inline-flex">
            <Wordmark />
          </span>
        </div>
        <nav aria-label="Workspace navigation" className="min-h-0 flex-1 overflow-y-auto px-3 pb-4 pt-2">
          <p className="mx-3 mb-2 mt-2 hidden text-meta font-semibold uppercase tracking-[0.08em] text-muted lg:block">
            Host tools
          </p>
          <ul className="m-0 grid list-none gap-1 p-0">
            {OWNER_WORKSPACE_NAVIGATION.map((item) => (
              <li key={item.href}>
                <SidebarLink
                  active={item.href === activeHref}
                  count={pending}
                  href={item.href}
                  label={item.label}
                />
              </li>
            ))}
          </ul>
        </nav>
        <div className="border-t border-line p-3">
          <Link
            className={`flex min-h-11 items-center justify-center gap-2 rounded-lg bg-brand px-3 text-label font-semibold text-white no-underline hover:bg-brand-dark ${focusRing}`}
            href="/owner/listings/new"
            title="Add listing"
          >
            <Plus aria-hidden="true" size={18} />
            <span className="md:sr-only lg:not-sr-only">Add listing</span>
          </Link>
        </div>
      </aside>

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-20 border-b border-line bg-surface">
          <div className="mx-auto flex h-14 w-full max-w-[88rem] items-center justify-between gap-3 px-4 sm:px-6 md:h-16 lg:px-8">
            <div className="flex min-w-0 items-center gap-3">
              <span className="md:hidden">
                <Wordmark compact />
              </span>
              <p className="m-0 hidden min-w-0 truncate text-label text-muted md:block">
                <span>Host</span>
                <span aria-hidden="true" className="mx-2 text-line-strong">/</span>
                <span className="font-semibold text-ink">{currentLabel}</span>
              </p>
            </div>
            <BrowseAccountMenu user={user} />
          </div>
        </header>

        <div className="mx-auto w-full min-w-0 max-w-[88rem] flex-1 px-4 pb-28 pt-6 sm:px-6 md:pb-12 md:pt-8 lg:px-8">
          {children}
        </div>
      </div>

      <nav
        aria-label="Owner navigation"
        data-shell-bottom-bar=""
        className="fixed inset-x-0 bottom-0 z-[100] grid grid-cols-5 border-t border-line bg-surface px-2 pb-[calc(6px+env(safe-area-inset-bottom))] pt-1.5 md:hidden"
      >
        {PRIMARY_TABS.map((href) => {
          const item = OWNER_WORKSPACE_NAVIGATION.find((entry) => entry.href === href);
          if (!item) return null;
          return (
            <BottomTab
              active={href === activeHref}
              count={pending}
              href={href}
              key={href}
              label={item.label}
            />
          );
        })}
        <MoreMenu activeHref={activeHref} />
      </nav>
    </div>
  );
}
