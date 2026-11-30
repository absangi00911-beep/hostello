"use client";

import { useEffect, useState } from "react";
import { describeRequestError } from "@/lib/request-errors";

interface FavoritePage {
  data: { slug: string }[];
  hasMore: boolean;
}

export function readErrorMessage(value: unknown): string | undefined {
  if (
    typeof value === "object" &&
    value !== null &&
    "error" in value &&
    typeof value.error === "string"
  ) {
    return value.error;
  }
}

function isFavoritePage(value: unknown): value is FavoritePage {
  return (
    typeof value === "object" &&
    value !== null &&
    "data" in value &&
    Array.isArray(value.data) &&
    value.data.every(
      (favorite: unknown) =>
        typeof favorite === "object" &&
        favorite !== null &&
        "slug" in favorite &&
        typeof favorite.slug === "string",
    ) &&
    "hasMore" in value &&
    typeof value.hasMore === "boolean"
  );
}

export async function fetchSavedHostelSlugs(
  signal: AbortSignal,
): Promise<Set<string>> {
  const slugs = new Set<string>();
  let page = 1;
  let hasMore = true;

  while (hasMore) {
    const response = await fetch(
      `/api/favorites?page=${page}&limit=50`,
      { signal },
    );
    const result: unknown = await response.json();

    if (!response.ok) {
      throw new Error(
        readErrorMessage(result) ?? "Could not load your saved hostels.",
      );
    }
    if (!isFavoritePage(result) || (result.hasMore && result.data.length === 0)) {
      throw new Error("Could not load your saved hostels.");
    }

    for (const favorite of result.data) {
      slugs.add(favorite.slug);
    }
    hasMore = result.hasMore;
    page += 1;
  }

  return slugs;
}

/**
 * The student's saved hostels, shared by every browse screen that shows a save heart so the
 * home page and search results always agree. Only students have a wishlist: for anyone else
 * the state is immediately "ready" and empty. The server's answer is the source of truth;
 * `updateFavorite` only mirrors a change the server has already confirmed.
 */
export function useSavedHostels(accountRole: string | null | undefined) {
  const isStudent = accountRole === "STUDENT";
  const [savedSlugs, setSavedSlugs] = useState<Set<string>>(new Set());
  const [favoriteStateReady, setFavoriteStateReady] = useState(!isStudent);
  const [favoriteError, setFavoriteError] = useState<string | null>(null);
  const [favoriteReload, setFavoriteReload] = useState(0);

  useEffect(() => {
    if (!isStudent) {
      setFavoriteStateReady(true);
      setFavoriteError(null);
      setSavedSlugs(new Set());
      return;
    }

    const controller = new AbortController();

    async function loadFavorites() {
      setFavoriteStateReady(false);
      setFavoriteError(null);

      try {
        const slugs = await fetchSavedHostelSlugs(controller.signal);
        if (!controller.signal.aborted) {
          setSavedSlugs(slugs);
        }
      } catch (error) {
        if (controller.signal.aborted) return;
        setFavoriteError(
          describeRequestError(error, "Could not load your saved hostels."),
        );
      } finally {
        if (!controller.signal.aborted) {
          setFavoriteStateReady(true);
        }
      }
    }

    void loadFavorites();
    return () => controller.abort();
  }, [isStudent, favoriteReload]);

  function updateFavorite(slug: string, saved: boolean) {
    setSavedSlugs((current) => {
      const next = new Set(current);
      if (saved) {
        next.add(slug);
      } else {
        next.delete(slug);
      }
      return next;
    });
  }

  return {
    savedSlugs,
    favoriteStateReady,
    favoriteError,
    updateFavorite,
    reloadFavorites: () => setFavoriteReload((current) => current + 1),
  };
}
