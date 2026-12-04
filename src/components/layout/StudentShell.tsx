import Link from "next/link";
import type { ReactNode } from "react";
import type { BrowseAccountUser } from "@/components/auth/BrowseAccountMenu";
import { ArrowLeft } from "@/components/icons/HostelloIcons";
import { MobileTabNavigation } from "./MobileTabNavigation";
import { SiteHeader } from "./SiteHeader";
import { StudentNav } from "./StudentNav";
import { StudentPageActions } from "./StudentPageActions";
import { studentTabFor, type StudentNavId } from "@/lib/student-navigation";

interface StudentShellProps {
  user: BrowseAccountUser;
  /** Which destination is current; lights it in the sidebar and the bottom tab bar. */
  active: StudentNavId;
  title: string;
  description?: ReactNode;
  /** Primary actions for the page, shown to the right of the title. */
  actions?: ReactNode;
  /** A "back to ..." link above the title for pages one level down. */
  back?: { href: string; label: string };
  children: ReactNode;
}

/**
 * The frame every signed-in student page shares.
 *
 * - Phones: page title and two round buttons on top, content in one column,
 *   five-tab bar fixed to the bottom.
 * - Tablets (721px and up): site header plus a narrow icon rail.
 * - Desktops (1024px and up): the rail grows into a labelled sidebar.
 *
 * The content column lines up with the logo and account menu in the header
 * (same width and gutters), so nothing jumps when moving between pages.
 */
export function StudentShell({
  actions,
  active,
  back,
  children,
  description,
  title,
  user,
}: StudentShellProps) {
  return (
    <>
      <SiteHeader user={user} />
      <div className="flex-1 bg-canvas text-ink">
        <div className="mx-auto grid w-[calc(100%-var(--page-gutter-mobile))] gap-x-6 py-5 min-[721px]:w-[calc(100%-var(--page-gutter-tablet))] min-[721px]:grid-cols-[5.5rem_minmax(0,1fr)] min-[721px]:py-8 min-[961px]:w-[min(1920px,calc(100%-var(--page-gutter-total)))] lg:grid-cols-[13.5rem_minmax(0,1fr)] lg:gap-x-10 lg:py-10">
          <StudentNav active={active} />
          <main className="min-w-0 pb-4" id="main-content">
            <header className="mb-5 flex flex-wrap items-start justify-between gap-x-4 gap-y-3 min-[721px]:mb-7">
              <div className="min-w-0 flex-1">
                {back ? (
                  <Link
                    className="mb-1 -ml-1 inline-flex min-h-11 items-center gap-1.5 rounded-lg px-1 text-label font-semibold text-muted no-underline hover:text-ink focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand"
                    href={back.href}
                  >
                    <ArrowLeft aria-hidden="true" size={16} />
                    {back.label}
                  </Link>
                ) : null}
                <h1 className="m-0 text-headline font-semibold text-ink">{title}</h1>
                {description ? (
                  <div className="mt-1 max-w-[60ch] text-label leading-5 text-muted">
                    {description}
                  </div>
                ) : null}
              </div>
              <div className="flex flex-none items-center gap-2">
                {actions}
                <StudentPageActions />
              </div>
            </header>
            {children}
          </main>
        </div>
      </div>
      <MobileTabNavigation activeTab={studentTabFor(active)} role="STUDENT" />
    </>
  );
}
