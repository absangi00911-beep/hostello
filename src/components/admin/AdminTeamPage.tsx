"use client";

import { useEffect, useState } from "react";
import { fieldClassName, primaryButtonClassName, secondaryButtonClassName } from "@/components/owner/ListingFormFields";
import { LoadingLabel } from "@/components/ui/LoadingLabel";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { describeRequestError } from "@/lib/request-errors";
import { ADMIN_ROLES, ADMIN_ROLE_LABEL, ADMIN_ROLE_SUMMARY, type AdminRole } from "@/lib/admin-permissions";
import { AdminEmpty, AdminErrorPanel, AdminLoading, AdminPage, AdminPanel } from "./AdminPage";
import { changeAdminTier, fetchAdminTeam, type AdminTeamMember } from "./adminTeam";

export type ChangeTierAction = (member: AdminTeamMember, tier: AdminRole) => Promise<string | null>;

function TierControl({ member, onChange }: { member: AdminTeamMember; onChange: ChangeTierAction }) {
  const [choice, setChoice] = useState<AdminRole | "">(member.adminRole ?? "");
  const [step, setStep] = useState<"idle" | "confirm" | "busy">("idle");
  const [error, setError] = useState<string | null>(null);

  if (member.isYou) {
    return <span className="text-label text-muted">You cannot change your own tier.</span>;
  }
  const changed = choice !== "" && choice !== member.adminRole;

  return (
    <div className="grid gap-2">
      <label className="grid gap-1 text-label font-semibold text-ink">
        Tier for {member.name}
        <select
          className={fieldClassName}
          disabled={step === "busy"}
          onChange={(event) => {
            setChoice(event.target.value as AdminRole | "");
            setStep("idle");
            setError(null);
          }}
          value={choice}
        >
          {member.adminRole === null ? <option value="">No tier assigned</option> : null}
          {ADMIN_ROLES.map((role) => (
            <option key={role} value={role}>
              {ADMIN_ROLE_LABEL[role]}
            </option>
          ))}
        </select>
      </label>
      {changed && step === "idle" ? (
        <button className={secondaryButtonClassName} onClick={() => setStep("confirm")} type="button">
          Change tier
        </button>
      ) : null}
      {changed && step !== "idle" ? (
        <div className="grid gap-2">
          <p className="m-0 text-label text-ink">
            Make {member.name} a {ADMIN_ROLE_LABEL[choice as AdminRole]}? It takes effect on their next click.
          </p>
          <div className="flex flex-wrap gap-2">
            <button
              aria-busy={step === "busy"}
              className={primaryButtonClassName}
              disabled={step === "busy"}
              onClick={async () => {
                setStep("busy");
                setError(null);
                const failure = await onChange(member, choice as AdminRole);
                if (failure) {
                  setError(failure);
                  setStep("confirm");
                } else {
                  setStep("idle");
                }
              }}
              type="button"
            >
              <LoadingLabel loading={step === "busy"} loadingText="Saving…">
                Yes, change it
              </LoadingLabel>
            </button>
            <button
              className={secondaryButtonClassName}
              disabled={step === "busy"}
              onClick={() => {
                setChoice(member.adminRole ?? "");
                setStep("idle");
              }}
              type="button"
            >
              Cancel
            </button>
          </div>
        </div>
      ) : null}
      {error ? (
        <p className="m-0 text-label text-danger" role="alert">
          {error}
        </p>
      ) : null}
    </div>
  );
}

function TierBadge({ tier }: { tier: AdminRole | null }) {
  return tier ? (
    <StatusBadge tone={tier === "SUPER_ADMIN" ? "info" : "neutral"}>{ADMIN_ROLE_LABEL[tier]}</StatusBadge>
  ) : (
    <StatusBadge tone="warning">No tier</StatusBadge>
  );
}

export interface AdminTeamContentProps {
  members: AdminTeamMember[] | null;
  isLoading: boolean;
  loadError: string | null;
  onRetry: () => void;
  onChange: ChangeTierAction;
}

export function AdminTeamContent({ members, isLoading, loadError, onRetry, onChange }: AdminTeamContentProps) {
  return (
    <AdminPage
      description="Choose what each admin can do. A tier change applies on that admin's next click."
      title="Admin team"
    >
      <AdminPanel title="What each tier can do">
        <dl className="m-0 grid gap-3 md:grid-cols-3">
          {ADMIN_ROLES.map((role) => (
            <div key={role}>
              <dt className="text-label font-semibold text-ink">{ADMIN_ROLE_LABEL[role]}</dt>
              <dd className="m-0 text-label text-muted">{ADMIN_ROLE_SUMMARY[role]}</dd>
            </div>
          ))}
        </dl>
        <p className="m-0 text-label text-muted">
          Student verification belongs to Moderators because a verification cannot be decided without opening the
          student&apos;s document. An admin with no tier can open nothing until a Super admin assigns one.
        </p>
      </AdminPanel>

      {isLoading ? (
        <AdminLoading message="Loading admin team..." />
      ) : loadError || !members ? (
        <AdminErrorPanel message={loadError ?? "Could not load the admin team."} onRetry={onRetry} />
      ) : members.length === 0 ? (
        <AdminEmpty title="No admin accounts." />
      ) : (
        <ul className="m-0 grid list-none items-start gap-3 p-0 lg:grid-cols-2">
          {members.map((member) => (
            <li className="grid gap-3 rounded-xl border border-line bg-surface p-4" key={member.id}>
              <div className="min-w-0">
                <p className="m-0 flex flex-wrap items-center gap-2 text-body font-semibold text-ink">
                  {member.name}
                  {member.isYou ? <StatusBadge tone="neutral">You</StatusBadge> : null}
                  <TierBadge tier={member.adminRole} />
                </p>
                <p className="m-0 break-all text-label text-muted">{member.email}</p>
              </div>
              <TierControl key={`${member.id}:${member.adminRole ?? "none"}`} member={member} onChange={onChange} />
            </li>
          ))}
        </ul>
      )}
    </AdminPage>
  );
}

export function AdminTeamPage() {
  const [members, setMembers] = useState<AdminTeamMember[] | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [retryCount, setRetryCount] = useState(0);

  useEffect(() => {
    const controller = new AbortController();
    setIsLoading(true);
    setLoadError(null);
    fetchAdminTeam(controller.signal)
      .then(setMembers)
      .catch((error: unknown) => {
        if (controller.signal.aborted) return;
        setLoadError(describeRequestError(error, "Could not load the admin team."));
      })
      .finally(() => {
        if (!controller.signal.aborted) setIsLoading(false);
      });
    return () => controller.abort();
  }, [retryCount]);

  return (
    <AdminTeamContent
      isLoading={isLoading}
      loadError={loadError}
      members={members}
      onChange={async (member, tier) => {
        const failure = await changeAdminTier(member.id, tier);
        if (failure) return failure;
        setMembers((current) =>
          current ? current.map((entry) => (entry.id === member.id ? { ...entry, adminRole: tier } : entry)) : current,
        );
        return null;
      }}
      onRetry={() => setRetryCount((count) => count + 1)}
    />
  );
}
