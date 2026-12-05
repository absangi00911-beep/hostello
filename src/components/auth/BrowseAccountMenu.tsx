"use client";

import * as DropdownMenu from "@radix-ui/react-dropdown-menu";
import { AvatarImage } from "@/components/AvatarImage";
import Link from "next/link";
import { signOut } from "next-auth/react";
import { useRouter } from "next/navigation";
import { UserRound, ChevronDown } from "@/components/icons/HostelloIcons";
import { useState } from "react";
import {
  formatUnreadCount,
  useUnreadNotificationCount,
} from "@/components/notifications/useUnreadNotificationCount";
import { getAccountNavigationItems } from "@/lib/product-navigation";
import { LoginDialogTrigger } from "./LoginDialogTrigger";
import { LoadingLabel } from "@/components/ui/LoadingLabel";

export interface BrowseAccountUser {
  name?: string | null;
  email?: string | null;
  avatar?: string | null;
  role: "STUDENT" | "OWNER" | "ADMIN";
}

export function BrowseAccountMenu({
  user,
}: {
  user: BrowseAccountUser | null;
}) {
  const router = useRouter();
  const [isSigningOut, setIsSigningOut] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const unreadCount = useUnreadNotificationCount(user !== null);

  if (!user) {
    return (
      <LoginDialogTrigger
        className="browse-sign-in grid size-11 place-items-center rounded-full border border-line text-ink transition-[box-shadow,background-color] duration-[160ms] hover:bg-surface-muted hover:shadow-[0_2px_5px_rgb(15_23_42_/_12%)] focus-visible:outline-2 focus-visible:outline-brand focus-visible:outline-offset-2"
        ariaLabel="Sign in"
      >
        <UserRound aria-hidden="true" size={18} />
      </LoginDialogTrigger>
    );
  }

  const displayName =
    user.name?.trim() || user.email?.split("@")[0] || "Account";
  const initial = Array.from(displayName)[0]?.toLocaleUpperCase() ?? "A";

  async function handleSignOut() {
    setErrorMessage(null);
    setIsSigningOut(true);
    try {
      await signOut({ redirect: false });
      router.refresh();
    } catch {
      setErrorMessage("We couldn't sign you out. Please try again.");
    } finally {
      setIsSigningOut(false);
    }
  }

  return (
    // Non-modal: a modal menu marks the rest of the page aria-hidden, which strands the focusable
    // skip links (axe: aria-hidden-focus). This menu is a short list of links, so it doesn't need to trap.
    <DropdownMenu.Root modal={false}>
      <DropdownMenu.Trigger
        aria-label={`Account menu for ${displayName}${
          unreadCount > 0
            ? `, ${unreadCount} unread ${
                unreadCount === 1 ? "notification" : "notifications"
              }`
            : ""
        }`}
        className="browse-account-trigger inline-flex min-h-11 max-w-[220px] cursor-pointer items-center gap-2 rounded-full border border-line bg-white py-[5px] pr-[10px] pl-[6px] text-ink transition-[box-shadow,background-color] duration-[160ms] hover:bg-surface-muted hover:shadow-[0_2px_5px_rgb(15_23_42_/_12%)] focus-visible:outline-2 focus-visible:outline-brand focus-visible:outline-offset-2 data-[state=open]:bg-surface-muted data-[state=open]:shadow-[0_2px_5px_rgb(15_23_42_/_12%)]"
      >
        <span
          aria-hidden="true"
          className="relative grid h-8 w-8 shrink-0 place-items-center rounded-full bg-brand text-label font-bold text-white"
        >
          <AvatarImage
            alt=""
            className="h-full w-full rounded-full object-cover"
            fallback={initial}
            height={32}
            src={user.avatar}
            width={32}
          />
          {unreadCount > 0 && (
            <span
              className="absolute -right-1 -top-1 grid min-w-[18px] place-items-center rounded-full border-2 border-white bg-danger px-[3px] text-meta font-bold leading-[14px] text-white"
              data-testid="unread-badge"
            >
              {formatUnreadCount(unreadCount)}
            </span>
          )}
        </span>
        <span className="max-w-[120px] overflow-hidden text-ellipsis whitespace-nowrap text-label font-semibold [@media(max-width:720px)]:hidden">
          {displayName}
        </span>
        <ChevronDown aria-hidden="true" size={15} />
      </DropdownMenu.Trigger>
      <DropdownMenu.Portal>
        <DropdownMenu.Content
          align="end"
          className="z-[1100] max-h-[min(80dvh,560px)] min-w-[220px] overflow-y-auto rounded-xl border border-line bg-white p-2 text-ink shadow-[0_8px_24px_rgb(15_23_42_/_14%)]"
          sideOffset={8}
        >
          <DropdownMenu.Label className="overflow-hidden px-[9px] py-[7px] text-ellipsis whitespace-nowrap text-label font-[650]">
            {displayName}
          </DropdownMenu.Label>
          {user.email && (
            <div className="overflow-hidden px-[9px] pt-0 pb-[7px] text-ellipsis whitespace-nowrap text-label text-muted">
              {user.email}
            </div>
          )}
          <DropdownMenu.Separator className="my-[5px] h-px bg-line" />
          {getAccountNavigationItems(user.role).map(({ label, href }) => (
            <DropdownMenu.Item asChild key={href}>
              <Link
                className="flex min-h-11 items-center justify-between gap-3 rounded-[7px] px-[9px] text-label text-ink no-underline hover:bg-surface-muted focus-visible:bg-surface-muted focus-visible:outline-2 focus-visible:outline-brand focus-visible:outline-offset-2"
                href={href}
              >
                <span>{label}</span>
                {href === "/notifications" && unreadCount > 0 && (
                  <span className="rounded-full bg-danger px-[7px] text-meta font-bold leading-[18px] text-white">
                    {formatUnreadCount(unreadCount)}
                  </span>
                )}
              </Link>
            </DropdownMenu.Item>
          ))}
          <DropdownMenu.Separator className="my-[5px] h-px bg-line" />
          {errorMessage && (
            <p
              className="mx-[9px] my-[5px] text-label text-danger"
              role="alert"
            >
              {errorMessage}
            </p>
          )}
          <DropdownMenu.Item
            className="flex min-h-11 cursor-pointer items-center rounded-[7px] px-[9px] text-label outline-none hover:bg-surface-muted focus-visible:bg-surface-muted focus-visible:outline-2 focus-visible:outline-brand focus-visible:outline-offset-2 data-[disabled]:cursor-wait data-[disabled]:opacity-60"
            disabled={isSigningOut}
            onSelect={(event) => {
              event.preventDefault();
              void handleSignOut();
            }}
          >
            <LoadingLabel loading={isSigningOut} loadingText="Signing out…">Sign out</LoadingLabel>
          </DropdownMenu.Item>
        </DropdownMenu.Content>
      </DropdownMenu.Portal>
    </DropdownMenu.Root>
  );
}
