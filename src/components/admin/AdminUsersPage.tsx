"use client";

import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";
import {
  fieldClassName,
  primaryButtonClassName,
  secondaryButtonClassName,
} from "@/components/owner/ListingFormFields";
import { LoadingLabel } from "@/components/ui/LoadingLabel";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { describeRequestError } from "@/lib/request-errors";
import {
  AdminEmpty,
  AdminErrorPanel,
  AdminLoading,
  AdminPage,
  AdminPanel,
  AdminTabs,
} from "./AdminPage";
import {
  ADMIN_USER_ROLE_TABS,
  fetchAdminUsers,
  revokeUserSessions,
  setUserSuspension,
  type AdminUser,
  type AdminUserRoleFilter,
} from "./adminUsers";

const dateFormatter = new Intl.DateTimeFormat("en-PK", {
  day: "numeric",
  month: "short",
  year: "numeric",
  timeZone: "Asia/Karachi",
});

const ROLE_LABEL: Record<AdminUser["role"], string> = {
  STUDENT: "Student",
  OWNER: "Owner",
  ADMIN: "Admin",
};

export type RevokeAction = (user: AdminUser) => Promise<string | null>;
export type SuspensionChange = { action: "suspend"; reason: string } | { action: "restore" };
export type SuspensionAction = (user: AdminUser, change: SuspensionChange) => Promise<string | null>;

/** Suspend asks for a reason first; restore is a single confirm. Neither applies to admins. */
function SuspensionControl({ user, onChange }: { user: AdminUser; onChange: SuspensionAction }) {
  const [step, setStep] = useState<"idle" | "confirm" | "busy">("idle");
  const [reason, setReason] = useState("");
  const [error, setError] = useState<string | null>(null);

  if (user.role === "ADMIN") return null;

  const restoring = user.suspended;
  const trimmed = reason.trim();
  const canSubmit = restoring || (trimmed.length >= 3 && trimmed.length <= 500);

  if (step === "idle") {
    return (
      <button
        aria-label={`${restoring ? "Restore" : "Suspend"} ${user.name}`}
        className={restoring ? secondaryButtonClassName : "btn-danger"}
        onClick={() => setStep("confirm")}
        type="button"
      >
        {restoring ? "Restore account" : "Suspend account"}
      </button>
    );
  }

  return (
    <div className="grid gap-2">
      <p className="m-0 text-label text-ink">
        {restoring
          ? `Let ${user.name} sign in again?`
          : `Suspend ${user.name}? They are signed out of every device and cannot sign in until restored.`}
      </p>
      {restoring ? null : (
        <label className="grid gap-1 text-label font-semibold text-ink">
          Reason (kept for the team)
          <textarea
            className={fieldClassName}
            maxLength={500}
            onChange={(event) => setReason(event.target.value)}
            rows={3}
            value={reason}
          />
        </label>
      )}
      {error ? (
        <p className="m-0 text-label text-danger" role="alert">
          {error}
        </p>
      ) : null}
      <div className="flex flex-wrap gap-2">
        <button
          aria-busy={step === "busy"}
          className={restoring ? primaryButtonClassName : "btn-danger"}
          disabled={step === "busy" || !canSubmit}
          onClick={async () => {
            setStep("busy");
            setError(null);
            const failure = await onChange(
              user,
              restoring ? { action: "restore" } : { action: "suspend", reason: trimmed },
            );
            if (failure) {
              setError(failure);
              setStep("confirm");
            } else {
              setReason("");
              setStep("idle");
            }
          }}
          type="button"
        >
          <LoadingLabel loading={step === "busy"} loadingText="Saving…">
            {restoring ? "Yes, restore" : "Yes, suspend"}
          </LoadingLabel>
        </button>
        <button
          className={secondaryButtonClassName}
          disabled={step === "busy"}
          onClick={() => setStep("idle")}
          type="button"
        >
          Cancel
        </button>
      </div>
    </div>
  );
}

export function AccountActions({
  user,
  onRevoke,
  onSuspension,
}: {
  user: AdminUser;
  onRevoke: RevokeAction;
  onSuspension: SuspensionAction;
}) {
  return (
    <div className="grid gap-3">
      {user.suspended && user.suspendedReason ? (
        <p className="m-0 text-label text-muted">Reason: {user.suspendedReason}</p>
      ) : null}
      <SuspensionControl onChange={onSuspension} user={user} />
      {user.suspended ? null : <RevokeControl onRevoke={onRevoke} user={user} />}
    </div>
  );
}

/** Two-step control: the first tap asks, the second signs the person out of every device. */
function RevokeControl({ user, onRevoke }: { user: AdminUser; onRevoke: RevokeAction }) {
  const [step, setStep] = useState<"idle" | "confirm" | "busy" | "done">("idle");
  const [error, setError] = useState<string | null>(null);

  if (user.role === "ADMIN") {
    return <span className="text-label text-muted">Not available for admins</span>;
  }
  if (step === "done") {
    return (
      <p className="m-0 text-label font-semibold text-brand-dark" role="status">
        Signed out everywhere
      </p>
    );
  }
  if (step === "idle") {
    return (
      <button
        aria-label={`Sign ${user.name} out everywhere`}
        className={secondaryButtonClassName}
        onClick={() => setStep("confirm")}
        type="button"
      >
        Sign out everywhere
      </button>
    );
  }
  return (
    <div className="grid gap-2">
      <p className="m-0 text-label text-ink">
        Sign {user.name} out of every device? They can sign in again straight away.
      </p>
      {error ? (
        <p className="m-0 text-label text-danger" role="alert">
          {error}
        </p>
      ) : null}
      <div className="flex flex-wrap gap-2">
        <button
          className="btn-danger border-0"
          disabled={step === "busy"}
          aria-busy={step === "busy"}
          onClick={async () => {
            setStep("busy");
            setError(null);
            const failure = await onRevoke(user);
            if (failure) {
              setError(failure);
              setStep("confirm");
            } else {
              setStep("done");
            }
          }}
          type="button"
        >
          <LoadingLabel loading={step === "busy"} loadingText="Signing out…">
            Yes, sign out
          </LoadingLabel>
        </button>
        <button
          className={secondaryButtonClassName}
          disabled={step === "busy"}
          onClick={() => setStep("idle")}
          type="button"
        >
          Cancel
        </button>
      </div>
    </div>
  );
}

export function Flags({ user }: { user: AdminUser }) {
  return (
    <div className="flex flex-wrap gap-1.5">
      <StatusBadge tone="neutral">{ROLE_LABEL[user.role]}</StatusBadge>
      {!user.emailVerified ? <StatusBadge tone="warning">Email unverified</StatusBadge> : null}
      {user.role === "STUDENT" && user.studentVerified ? (
        <StatusBadge tone="info">Student verified</StatusBadge>
      ) : null}
      {user.suspended ? <StatusBadge tone="danger">Suspended</StatusBadge> : null}
      {user.deletionRequested ? <StatusBadge tone="danger">Deletion requested</StatusBadge> : null}
    </div>
  );
}

function activity(user: AdminUser) {
  if (user.role === "OWNER") return `${user.hostelCount} ${user.hostelCount === 1 ? "listing" : "listings"}`;
  return `${user.bookingCount} ${user.bookingCount === 1 ? "booking" : "bookings"}`;
}

function UserCard({
  user,
  onRevoke,
  onSuspension,
}: {
  user: AdminUser;
  onRevoke: RevokeAction;
  onSuspension: SuspensionAction;
}) {
  return (
    <li className="grid gap-3 rounded-xl border border-line bg-surface p-4">
      <div className="min-w-0">
        <p className="m-0 text-body font-semibold text-ink">
          <Link className="text-ink no-underline hover:underline" href={`/admin/users/${encodeURIComponent(user.id)}`}>
            {user.name}
          </Link>
        </p>
        <p className="m-0 break-all text-label text-muted">{user.email}</p>
      </div>
      <Flags user={user} />
      <p className="m-0 text-label text-muted">
        {activity(user)} · Joined {dateFormatter.format(new Date(user.createdAt))}
        {user.city ? ` · ${user.city}` : ""}
      </p>
      <AccountActions onRevoke={onRevoke} onSuspension={onSuspension} user={user} />
    </li>
  );
}

function UsersTable({
  users,
  onRevoke,
  onSuspension,
}: {
  users: AdminUser[];
  onRevoke: RevokeAction;
  onSuspension: SuspensionAction;
}) {
  const head = "px-4 py-3 text-left text-meta font-semibold uppercase tracking-[0.06em] text-muted";
  return (
    <div className="overflow-x-auto">
      <table className="w-full min-w-[52rem] border-collapse text-label">
        <caption className="sr-only">Accounts</caption>
        <thead className="bg-surface-muted">
          <tr>
            <th className={head} scope="col">Account</th>
            <th className={head} scope="col">Status</th>
            <th className={head} scope="col">Activity</th>
            <th className={head} scope="col">Joined</th>
            <th className={head} scope="col">Actions</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-line">
          {users.map((user) => (
            <tr key={user.id} className="align-top hover:bg-surface-muted/60">
              <th className="px-4 py-3 text-left font-normal" scope="row">
                <Link
                  className="block font-semibold text-ink no-underline hover:underline"
                  href={`/admin/users/${encodeURIComponent(user.id)}`}
                >
                  {user.name}
                </Link>
                <span className="block break-all text-muted">{user.email}</span>
              </th>
              <td className="px-4 py-3"><Flags user={user} /></td>
              <td className="whitespace-nowrap px-4 py-3 text-ink">{activity(user)}</td>
              <td className="whitespace-nowrap px-4 py-3 text-muted">
                {dateFormatter.format(new Date(user.createdAt))}
              </td>
              <td className="min-w-64 px-4 py-3">
                <AccountActions onRevoke={onRevoke} onSuspension={onSuspension} user={user} />
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

export interface AdminUsersContentProps {
  role: AdminUserRoleFilter;
  searchInput: string;
  users: AdminUser[];
  total: number;
  hasMore: boolean;
  isLoading: boolean;
  isLoadingMore: boolean;
  loadError: string | null;
  moreError: string | null;
  onRoleChange: (role: AdminUserRoleFilter) => void;
  onSearchInputChange: (value: string) => void;
  onSearch: () => void;
  onRetry: () => void;
  onLoadMore: () => void;
  onRevoke: RevokeAction;
  onSuspension: SuspensionAction;
}

export function AdminUsersContent({
  role,
  searchInput,
  users,
  total,
  hasMore,
  isLoading,
  isLoadingMore,
  loadError,
  moreError,
  onRoleChange,
  onSearchInputChange,
  onSearch,
  onRetry,
  onLoadMore,
  onRevoke,
  onSuspension,
}: AdminUsersContentProps) {
  return (
    <AdminPage
      title="Users"
      description="Find any account, sign it out of every device, or suspend it. Newest accounts come first."
    >
      <AdminTabs
        label="Account type"
        onChange={onRoleChange}
        options={ADMIN_USER_ROLE_TABS}
        value={role}
      />
      <form
        className="flex gap-2"
        onSubmit={(event) => {
          event.preventDefault();
          onSearch();
        }}
        role="search"
      >
        <input
          aria-label="Search users by name or email"
          className={fieldClassName}
          maxLength={100}
          onChange={(event) => onSearchInputChange(event.target.value)}
          placeholder="Search by name or email"
          type="search"
          value={searchInput}
        />
        <button className={secondaryButtonClassName} type="submit">
          Search
        </button>
      </form>

      {isLoading ? (
        <AdminLoading message="Loading users..." />
      ) : loadError ? (
        <AdminErrorPanel message={loadError} onRetry={onRetry} />
      ) : users.length === 0 ? (
        <AdminEmpty hint="Try a different name, email or account type." title="No users match." />
      ) : (
        <>
          <p aria-live="polite" className="m-0 text-label text-muted">
            {total} {total === 1 ? "user" : "users"}
          </p>
          <ul className="m-0 grid list-none gap-3 p-0 md:hidden">
            {users.map((user) => (
              <UserCard key={user.id} onRevoke={onRevoke} onSuspension={onSuspension} user={user} />
            ))}
          </ul>
          <AdminPanel className="hidden md:block" flush>
            <UsersTable onRevoke={onRevoke} onSuspension={onSuspension} users={users} />
          </AdminPanel>
        </>
      )}

      {moreError ? <AdminErrorPanel message={moreError} /> : null}
      {hasMore ? (
        <button
          aria-busy={isLoadingMore}
          className={`${secondaryButtonClassName} w-full md:w-fit`}
          disabled={isLoadingMore}
          onClick={onLoadMore}
          type="button"
        >
          <LoadingLabel loading={isLoadingMore} loadingText="Loading…">Load more users</LoadingLabel>
        </button>
      ) : null}
    </AdminPage>
  );
}

export function AdminUsersPage() {
  const [role, setRole] = useState<AdminUserRoleFilter>("ALL");
  const [searchInput, setSearchInput] = useState("");
  const [search, setSearch] = useState("");
  const [users, setUsers] = useState<AdminUser[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [hasMore, setHasMore] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const [isLoadingMore, setIsLoadingMore] = useState(false);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [moreError, setMoreError] = useState<string | null>(null);
  const [retryCount, setRetryCount] = useState(0);
  // Bumped whenever the filter changes so a slow "load more" for an old filter is dropped.
  const generation = useRef(0);

  useEffect(() => {
    const controller = new AbortController();
    generation.current += 1;
    setIsLoading(true);
    setIsLoadingMore(false);
    setLoadError(null);
    setMoreError(null);
    fetchAdminUsers(role, search, 1, controller.signal)
      .then((result) => {
        setUsers(result.data);
        setTotal(result.total);
        setPage(result.page);
        setHasMore(result.hasMore);
      })
      .catch((error: unknown) => {
        if (controller.signal.aborted) return;
        setLoadError(describeRequestError(error, "Could not load users."));
      })
      .finally(() => {
        if (!controller.signal.aborted) setIsLoading(false);
      });
    return () => controller.abort();
  }, [role, search, retryCount]);

  const loadMore = useCallback(async () => {
    const started = generation.current;
    setIsLoadingMore(true);
    setMoreError(null);
    try {
      const result = await fetchAdminUsers(role, search, page + 1);
      if (started !== generation.current) return;
      setUsers((current) => {
        const seen = new Set(current.map((user) => user.id));
        return [...current, ...result.data.filter((user) => !seen.has(user.id))];
      });
      setTotal(result.total);
      setPage(result.page);
      setHasMore(result.hasMore);
    } catch (error) {
      if (started !== generation.current) return;
      setMoreError(describeRequestError(error, "Could not load more users."));
    } finally {
      if (started === generation.current) setIsLoadingMore(false);
    }
  }, [page, role, search]);

  return (
    <AdminUsersContent
      hasMore={hasMore}
      isLoading={isLoading}
      isLoadingMore={isLoadingMore}
      loadError={loadError}
      moreError={moreError}
      onLoadMore={() => void loadMore()}
      onRetry={() => setRetryCount((count) => count + 1)}
      onRevoke={(user) => revokeUserSessions(user.id)}
      onSuspension={async (user, change) => {
        const failure = await setUserSuspension(user.id, change);
        if (failure) return failure;
        setUsers((current) =>
          current.map((entry) =>
            entry.id === user.id
              ? {
                  ...entry,
                  suspended: change.action === "suspend",
                  suspendedReason: change.action === "suspend" ? change.reason : null,
                }
              : entry,
          ),
        );
        return null;
      }}
      onRoleChange={setRole}
      onSearch={() => setSearch(searchInput.trim())}
      onSearchInputChange={setSearchInput}
      role={role}
      searchInput={searchInput}
      total={total}
      users={users}
    />
  );
}
