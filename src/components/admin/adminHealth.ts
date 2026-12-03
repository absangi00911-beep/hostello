import { readAdminError } from "./adminListings";

export type CronCheckStatus = "ok" | "stale" | "error" | "never_run";

export interface CronCheck {
  name: string;
  label: string;
  status: CronCheckStatus;
  ranAt: string | null;
}

export interface CronHealth {
  healthy: boolean;
  checkedAt: string;
  crons: CronCheck[];
}

const STATUSES: readonly string[] = ["ok", "stale", "error", "never_run"];

export function parseCronHealth(payload: unknown): CronHealth | null {
  if (typeof payload !== "object" || payload === null) return null;
  const record = payload as Record<string, unknown>;
  if (typeof record.healthy !== "boolean" || typeof record.checkedAt !== "string") return null;
  if (!Array.isArray(record.crons)) return null;
  const crons: CronCheck[] = [];
  for (const entry of record.crons) {
    if (typeof entry !== "object" || entry === null) return null;
    const item = entry as Record<string, unknown>;
    if (
      typeof item.name !== "string" ||
      typeof item.label !== "string" ||
      typeof item.status !== "string" ||
      !STATUSES.includes(item.status)
    ) {
      return null;
    }
    crons.push({
      name: item.name,
      label: item.label,
      status: item.status as CronCheckStatus,
      ranAt: typeof item.ranAt === "string" ? item.ranAt : null,
    });
  }
  return { healthy: record.healthy, checkedAt: record.checkedAt, crons };
}

export async function fetchCronHealth(signal?: AbortSignal): Promise<CronHealth> {
  // 207 means "some jobs degraded" and still carries the full body.
  const response = await fetch("/api/health/crons", { signal });
  const payload: unknown = await response.json().catch(() => null);
  if (!response.ok) throw new Error(readAdminError(payload, "Could not load job health."));
  const parsed = parseCronHealth(payload);
  if (!parsed) throw new Error("Could not load job health.");
  return parsed;
}

export const CRON_STATUS_LABEL: Record<CronCheckStatus, string> = {
  ok: "Running",
  stale: "Overdue",
  error: "Failed",
  never_run: "Never ran",
};
