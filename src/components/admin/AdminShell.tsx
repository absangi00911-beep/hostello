"use client";

import * as Dialog from "@radix-ui/react-dialog";
import { Ellipsis, ExternalLink, X } from "lucide-react";
import Link from "next/link";
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import {
  BrowseAccountMenu,
  type BrowseAccountUser,
} from "@/components/auth/BrowseAccountMenu";
import { describeRequestError } from "@/lib/request-errors";
import {
  ADMIN_NAV_GROUPS,
  ADMIN_TAB_HREFS,
  type AdminNavGroup,
  type AdminNavMeta,
} from "./adminNavMeta";
import { fetchAdminSummary, navBadgeCounts, type AdminSummary } from "./adminSummary";

interface AdminSummaryState {
  summary: AdminSummary | null;
  error: string | null;
  reload: () => void;
  /** The screens this admin's tier may open. null means unrestricted. */
  allowedHrefs: readonly string[] | null;
}

const AdminSummaryContext = createContext<AdminSummaryState>({
  summary: null,
  error: null,
  reload: () => undefined,
  allowedHrefs: null,
});

/** Queue counts fetched once by the shell and shared with the overview. */
export function useAdminSummary() {
  return useContext(AdminSummaryContext);
}

const focusRing =
  "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand";

const ALL_ITEMS: readonly AdminNavMeta[] = ADMIN_NAV_GROUPS.flatMap((group) => group.items);

function Count({ value, className = "" }: { value: number; className?: string }) {
  if (value <= 0) return null;
  return (
    <span
      className={`inline-grid min-w-5 place-items-center rounded-full bg-warm px-1.5 text-meta font-bold leading-5 tabular-nums text-ink ${className}`}
    >
      <span aria-hidden="true">{value > 99 ? "99+" : value}</span>
      <span className="sr-only">{value} waiting</span>
    </span>
  );
}

/** Sidebar on desktop (labels), icon rail on tablet (labels in the tooltip and to screen readers). */
function SideNav({
  activeHref,
  counts,
  groups,
}: {
  activeHref: string;
  counts: Record<string, number>;
  groups: readonly AdminNavGroup[];
}) {
  return (
    <nav aria-label="Workspace navigation" className="grid gap-5 px-2 pb-6 lg:px-3">
      {groups.map((group) => (
        <div key={group.label} className="grid gap-1">
          <p className="m-0 hidden px-3 pb-1 text-meta font-semibold uppercase tracking-[0.08em] text-white/45 lg:block">
            {group.label}
          </p>
          {group.items.map((item) => {
            const isActive = item.href === activeHref;
            const Icon = item.icon;
            const count = counts[item.href] ?? 0;
            return (
              <Link
                key={item.href}
                href={item.href}
                title={item.label}
                aria-current={isActive ? "page" : undefined}
                className={`relative flex min-h-11 items-center justify-center gap-3 rounded-lg px-0 text-label font-semibold no-underline transition-colors lg:justify-start lg:px-3 ${focusRing} ${
                  isActive
                    ? "bg-white/12 text-white"
                    : "text-white/65 hover:bg-white/8 hover:text-white"
                }`}
              >
                {isActive ? (
                  <span
                    aria-hidden="true"
                    className="absolute left-0 top-2 bottom-2 w-0.5 rounded-full bg-brand-soft"
                  />
                ) : null}
                <Icon aria-hidden="true" className="size-5 flex-none" strokeWidth={1.75} />
                <span className="sr-only lg:not-sr-only lg:flex-1">{item.label}</span>
                <Count
                  className="absolute right-1 top-1 lg:static"
                  value={count}
                />
              </Link>
            );
          })}
        </div>
      ))}
    </nav>
  );
}

function TabLink({
  item,
  isActive,
  count,
}: {
  item: AdminNavMeta;
  isActive: boolean;
  count: number;
}) {
  const Icon = item.icon;
  return (
    <Link
      href={item.href}
      aria-current={isActive ? "page" : undefined}
      className={`relative flex min-h-14 flex-col items-center justify-center gap-0.5 rounded-lg px-1 text-meta font-semibold no-underline ${focusRing} ${
        isActive ? "text-brand-dark" : "text-muted"
      }`}
    >
      <span className="relative">
        <Icon aria-hidden="true" className="size-6" strokeWidth={isActive ? 2.25 : 1.75} />
        <Count className="absolute -right-3 -top-1.5" value={count} />
      </span>
      <span>{item.short}</span>
    </Link>
  );
}

/** Phone navigation: four pinned destinations and a sheet for the rest. */
/** Up to four pinned tabs: the usual ones this admin may open, topped up from what they can reach. */
export function splitTabs(items: readonly AdminNavMeta[]) {
  const pinned = ADMIN_TAB_HREFS.map((href) => items.find((item) => item.href === href)).filter(
    (item): item is AdminNavMeta => Boolean(item),
  );
  const tabs = [...pinned];
  for (const item of items) {
    if (tabs.length >= ADMIN_TAB_HREFS.length) break;
    if (!tabs.includes(item)) tabs.push(item);
  }
  return { tabs, overflow: items.filter((item) => !tabs.includes(item)) };
}

function TabBar({
  activeHref,
  counts,
  groups,
}: {
  activeHref: string;
  counts: Record<string, number>;
  groups: readonly AdminNavGroup[];
}) {
  const [moreOpen, setMoreOpen] = useState(false);
  const { tabs, overflow } = splitTabs(groups.flatMap((group) => group.items));
  const overflowActive = overflow.some((item) => item.href === activeHref);
  const overflowCount = overflow.reduce((sum, item) => sum + (counts[item.href] ?? 0), 0);

  return (
    <nav
      aria-label="Workspace tabs"
      data-shell-bottom-bar=""
      className="fixed inset-x-0 bottom-0 z-40 border-t border-line bg-surface pb-[env(safe-area-inset-bottom)] md:hidden"
    >
      <div
        className="mx-auto grid max-w-lg gap-1 px-2 pt-1"
        style={{ gridTemplateColumns: `repeat(${tabs.length + (overflow.length > 0 ? 1 : 0)}, minmax(0, 1fr))` }}
      >
        {tabs.map((item) => (
          <TabLink
            key={item.href}
            count={counts[item.href] ?? 0}
            isActive={item.href === activeHref}
            item={item}
          />
        ))}
        {overflow.length > 0 ? (
        <Dialog.Root open={moreOpen} onOpenChange={setMoreOpen}>
          <Dialog.Trigger
            className={`relative flex min-h-14 flex-col items-center justify-center gap-0.5 rounded-lg px-1 text-meta font-semibold ${focusRing} ${
              overflowActive ? "text-brand-dark" : "text-muted"
            }`}
          >
            <span className="relative">
              <Ellipsis aria-hidden="true" className="size-6" strokeWidth={1.75} />
              <Count className="absolute -right-3 -top-1.5" value={overflowCount} />
            </span>
            <span>More</span>
          </Dialog.Trigger>
          <Dialog.Portal>
            <Dialog.Overlay className="fixed inset-0 z-50 bg-ink/50" />
            <Dialog.Content className="fixed inset-x-0 bottom-0 z-50 max-h-[85dvh] overflow-y-auto rounded-t-2xl bg-surface pb-[calc(1rem+env(safe-area-inset-bottom))] shadow-[0_-8px_24px_rgb(15_23_42_/_16%)] focus:outline-none">
              <div className="sticky top-0 flex items-center justify-between border-b border-line bg-surface px-4 py-3">
                <Dialog.Title className="m-0 text-title font-bold text-ink">
                  All admin sections
                </Dialog.Title>
                <Dialog.Close
                  aria-label="Close menu"
                  className={`grid size-11 place-items-center rounded-full text-muted hover:bg-surface-muted ${focusRing}`}
                >
                  <X aria-hidden="true" className="size-5" />
                </Dialog.Close>
              </div>
              <Dialog.Description className="sr-only">
                Jump to any admin section.
              </Dialog.Description>
              <div className="grid gap-4 px-3 pt-3">
                {groups.map((group) => (
                  <div key={group.label} className="grid gap-1">
                    <p className="m-0 px-3 text-meta font-semibold uppercase tracking-[0.08em] text-muted">
                      {group.label}
                    </p>
                    {group.items.map((item) => {
                      const Icon = item.icon;
                      const isActive = item.href === activeHref;
                      return (
                        <Link
                          key={item.href}
                          href={item.href}
                          aria-current={isActive ? "page" : undefined}
                          onClick={() => setMoreOpen(false)}
                          className={`flex min-h-12 items-center gap-3 rounded-lg px-3 text-body font-semibold no-underline ${focusRing} ${
                            isActive ? "bg-brand-soft text-brand-dark" : "text-ink hover:bg-surface-muted"
                          }`}
                        >
                          <Icon aria-hidden="true" className="size-5 flex-none" strokeWidth={1.75} />
                          <span className="flex-1">{item.label}</span>
                          <Count value={counts[item.href] ?? 0} />
                        </Link>
                      );
                    })}
                  </div>
                ))}
              </div>
            </Dialog.Content>
          </Dialog.Portal>
        </Dialog.Root>
        ) : null}
      </div>
    </nav>
  );
}

/**
 * The admin frame.
 *
 * Phone: a slim top bar and a bottom tab bar, content in one column.
 * Tablet: a 72px icon rail beside the content.
 * Desktop: a 256px grouped sidebar with live queue counts.
 *
 * The frame owns the page gutters, so a page only supplies its own content.
 */
export function AdminShell({
  user,
  activeHref,
  allowedHrefs,
  children,
}: {
  user: BrowseAccountUser;
  activeHref: string;
  /** Screens this admin's tier may open. Leave out for no restriction. */
  allowedHrefs?: readonly string[];
  children: ReactNode;
}) {
  const [summary, setSummary] = useState<AdminSummary | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [attempt, setAttempt] = useState(0);
  const reload = useCallback(() => setAttempt((value) => value + 1), []);

  useEffect(() => {
    const controller = new AbortController();
    fetchAdminSummary(controller.signal)
      .then((next) => {
        setSummary(next);
        setError(null);
      })
      .catch((cause: unknown) => {
        if (controller.signal.aborted) return;
        setError(describeRequestError(cause, "Could not load the summary."));
      });
    return () => controller.abort();
  }, [attempt, activeHref]);

  const groups = useMemo<readonly AdminNavGroup[]>(
    () =>
      allowedHrefs
        ? ADMIN_NAV_GROUPS.map((group) => ({
            ...group,
            items: group.items.filter((item) => allowedHrefs.includes(item.href)),
          })).filter((group) => group.items.length > 0)
        : ADMIN_NAV_GROUPS,
    [allowedHrefs],
  );
  const counts = useMemo(() => {
    const all = navBadgeCounts(summary);
    if (!allowedHrefs) return all;
    return Object.fromEntries(Object.entries(all).filter(([href]) => allowedHrefs.includes(href)));
  }, [summary, allowedHrefs]);
  const state = useMemo(
    () => ({ summary, error, reload, allowedHrefs: allowedHrefs ?? null }),
    [summary, error, reload, allowedHrefs],
  );
  const current = ALL_ITEMS.find((item) => item.href === activeHref);

  return (
    <AdminSummaryContext.Provider value={state}>
      <div className="min-h-dvh bg-canvas text-ink md:grid md:grid-cols-[4.5rem_minmax(0,1fr)] lg:grid-cols-[16rem_minmax(0,1fr)]">
        <aside className="hidden bg-ink md:sticky md:top-0 md:block md:h-dvh md:overflow-y-auto">
          <div className="flex h-16 items-center justify-center px-2 lg:justify-start lg:px-5">
            <Link
              href="/admin"
              aria-label="hostello admin home"
              className={`font-[Bai_Jamjuree] font-bold leading-none tracking-[-0.02em] text-white no-underline ${focusRing}`}
            >
              <span className="text-[28px] lg:hidden">h</span>
              <span className="hidden text-[30px] lg:inline">hostello</span>
              <span className="ml-2 hidden rounded bg-white/12 px-1.5 py-0.5 align-middle font-sans text-meta font-semibold tracking-normal text-white/80 lg:inline">
                admin
              </span>
            </Link>
          </div>
          <SideNav activeHref={activeHref} counts={counts} groups={groups} />
          <div className="px-2 pb-6 lg:px-3">
            <Link
              href="/"
              title="View the public site"
              className={`flex min-h-11 items-center justify-center gap-3 rounded-lg text-label font-semibold text-white/65 no-underline hover:bg-white/8 hover:text-white lg:justify-start lg:px-3 ${focusRing}`}
            >
              <ExternalLink aria-hidden="true" className="size-5 flex-none" strokeWidth={1.75} />
              <span className="sr-only lg:not-sr-only">View public site</span>
            </Link>
          </div>
        </aside>

        <div className="flex min-w-0 flex-col">
          <header className="sticky top-0 z-30 border-b border-line bg-surface pt-[env(safe-area-inset-top)]">
            <div className="flex min-h-14 items-center justify-between gap-3 px-4 sm:px-6 lg:px-8">
              <div className="flex min-w-0 items-center gap-3">
                <Link
                  href="/admin"
                  aria-label="hostello admin home"
                  className={`font-[Bai_Jamjuree] text-[26px] font-bold leading-none tracking-[-0.02em] text-brand no-underline md:hidden ${focusRing}`}
                >
                  hostello
                </Link>
                <span aria-hidden="true" className="h-5 w-px bg-line md:hidden" />
                <p className="m-0 truncate text-label font-semibold text-ink">
                  {current?.label ?? "Admin"}
                </p>
              </div>
              <BrowseAccountMenu user={user} />
            </div>
          </header>
          <div className="min-w-0 px-4 pb-[calc(5.5rem+env(safe-area-inset-bottom))] pt-5 sm:px-6 md:pb-12 md:pt-7 lg:px-8">
            {children}
          </div>
        </div>
        <TabBar activeHref={activeHref} counts={counts} groups={groups} />
      </div>
    </AdminSummaryContext.Provider>
  );
}
