/**
 * One place for the save / unsave request, so the home cards, the hostel gallery and the
 * wishlist all behave and word their errors the same way. The server's answer is the source of
 * truth: callers must show the `saved` value it returns, never assume the toggle worked.
 */

export type FavoriteOutcome =
  | { ok: true; saved: boolean; message: string }
  | {
      ok: false;
      kind: "unauthorized" | "failed" | "unconfirmed";
      message: string;
    };

const GENERIC_FAILURE = "Could not update your saved hostels. Please try again.";

function readError(value: unknown): string | undefined {
  if (
    typeof value === "object" &&
    value !== null &&
    "error" in value &&
    typeof value.error === "string" &&
    value.error.length > 0
  ) {
    return value.error;
  }
  return undefined;
}

function readSaved(value: unknown): boolean | undefined {
  if (
    typeof value === "object" &&
    value !== null &&
    "saved" in value &&
    typeof value.saved === "boolean"
  ) {
    return value.saved;
  }
  return undefined;
}

/** Sends DELETE when the hostel is currently saved, POST when it is not. */
export async function requestFavoriteChange(
  slug: string,
  currentlySaved: boolean,
  fetchImpl: typeof fetch = fetch,
): Promise<FavoriteOutcome> {
  try {
    const response = await fetchImpl(
      `/api/hostels/${encodeURIComponent(slug)}/favorite`,
      { method: currentlySaved ? "DELETE" : "POST" },
    );
    const result: unknown = await response.json().catch(() => null);

    if (!response.ok) {
      if (response.status === 401) {
        return {
          ok: false,
          kind: "unauthorized",
          message: "Sign in to save this hostel.",
        };
      }
      return { ok: false, kind: "failed", message: readError(result) ?? GENERIC_FAILURE };
    }

    const saved = readSaved(result);
    if (saved === undefined) {
      return {
        ok: false,
        kind: "unconfirmed",
        message: "Could not confirm the saved-hostel update.",
      };
    }
    return {
      ok: true,
      saved,
      message: saved ? "Hostel saved." : "Hostel removed from saved.",
    };
  } catch {
    return { ok: false, kind: "failed", message: GENERIC_FAILURE };
  }
}
