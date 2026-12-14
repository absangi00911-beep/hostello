"use client";

import { requestFavoriteChange } from "@/lib/hostel-favorite";
import Link from "next/link";
import {
  ArrowLeft,
  ArrowRight,
  ChevronRight,
  Heart,
  ShieldCheck,
  Star,
} from "@/components/icons/HostelloIcons";
import { useAutoAnimate } from "@formkit/auto-animate/react";
import { useAnimationControls, motion } from "motion/react";
import { useCallback, useEffect, useRef, useState } from "react";
import { LoginDialogTrigger } from "@/components/auth/LoginDialogTrigger";
import type { BrowseAccountUser } from "@/components/auth/BrowseAccountMenu";
import {
  hostelCardChipClassName,
  hostelCardImageClassName,
  hostelRowColumnsClassName,
} from "@/components/hostel-card-styles";
import { HostelCardImage } from "@/components/HostelCardImage";
import {
  HOSTEL_PRICE_UNIT_LABEL,
  hostelGenderBadgeLabel,
  type HostelGender,
} from "@/lib/hostel-card-labels";
import { getScrollBehavior } from "@/lib/scroll-behavior";
import {
  HostelCardImageZoom,
  HostelCardMotion,
  HostelCardPress,
} from "./HostelCardMotion";

export interface HostelListing {
  id: string;
  slug: string;
  name: string;
  city: string;
  area: string | null;
  pricePerMonth: number;
  coverImage: string | null;
  images: string[];
  rating: number;
  reviewCount: number;
  /** Who the hostel is for. Optional so a listing built without it still renders. */
  gender?: HostelGender;
  verified?: boolean;
}

const favoriteButtonClassName =
  "hostel-favorite-button absolute top-0 right-0 z-[2] grid size-[clamp(2.75rem,26cqw,3.25rem)] cursor-pointer place-items-center rounded-full border-0 bg-transparent text-white no-underline aria-pressed:text-brand-dark disabled:cursor-wait disabled:opacity-60 focus-visible:outline-2! focus-visible:outline-brand! focus-visible:outline-offset-[3px]!";

export function HostelFavoriteControl({
  hostel,
  accountRole,
  isSaved,
  favoriteStateReady,
  favoriteError,
  onFavoriteChange,
}: {
  hostel: Pick<HostelListing, "slug" | "name">;
  accountRole: BrowseAccountUser["role"] | null;
  isSaved: boolean;
  favoriteStateReady: boolean;
  favoriteError: string | null;
  onFavoriteChange: (slug: string, saved: boolean) => void;
}) {
  const [isSaving, setIsSaving] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [isError, setIsError] = useState(false);
  const [requiresSignIn, setRequiresSignIn] = useState(false);
  const heartControls = useAnimationControls();
  const wasSaved = useRef(isSaved);

  // Bounce the heart when a hostel is added to Wishlists (not on first render, and not
  // when it is removed). This runs after the server confirmed the change, so a failed
  // request does not celebrate. Reduced-motion visitors skip the scale (see MotionProvider).
  useEffect(() => {
    if (isSaved && !wasSaved.current) {
      void heartControls.start({
        scale: [1, 1.3, 1],
        transition: { duration: 0.3, times: [0, 0.4, 1], ease: "easeOut" },
      });
    }
    wasSaved.current = isSaved;
  }, [isSaved, heartControls]);

  if (accountRole === "OWNER" || accountRole === "ADMIN") return null;

  if (!accountRole) {
    return (
      <LoginDialogTrigger
        ariaLabel={`Sign in to save ${hostel.name} to Wishlists`}
        className={favoriteButtonClassName}
      >
        <Heart
          aria-hidden="true"
          className="size-[clamp(1.25rem,12cqw,1.5rem)] drop-shadow-[0_1px_2px_rgb(0_0_0/85%)]"
          fill="black"
          fillOpacity={0.5}
          stroke="white"
          strokeWidth={1.5}
        />
      </LoginDialogTrigger>
    );
  }

  async function toggleFavorite() {
    setIsSaving(true);
    setMessage(null);
    setIsError(false);
    setRequiresSignIn(false);

    const outcome = await requestFavoriteChange(hostel.slug, isSaved);
    if (outcome.ok) {
      onFavoriteChange(hostel.slug, outcome.saved);
    } else {
      setIsError(true);
      setRequiresSignIn(outcome.kind === "unauthorized");
    }
    setMessage(outcome.message);
    setIsSaving(false);
  }

  return (
    <>
      <button
        aria-label={
          isSaved
            ? `Remove ${hostel.name} from Wishlists`
            : `Save ${hostel.name} to Wishlists`
        }
        aria-pressed={isSaved}
        className={favoriteButtonClassName}
        disabled={isSaving || !favoriteStateReady || Boolean(favoriteError)}
        onClick={() => void toggleFavorite()}
        type="button"
      >
        <motion.span animate={heartControls} className="grid place-items-center">
          <Heart
            aria-hidden="true"
            className="size-[clamp(1.25rem,12cqw,1.5rem)] drop-shadow-[0_1px_2px_rgb(0_0_0/85%)]"
            fill={isSaved ? "currentColor" : "black"}
            fillOpacity={isSaved ? 1 : 0.5}
            stroke={isSaved ? "currentColor" : "white"}
            strokeWidth={1.5}
          />
        </motion.span>
      </button>
      {message && (
        <p
          className={`hostel-favorite-feedback mt-2 mb-0 text-label leading-[1.4] ${
            isError ? "text-danger" : "text-muted"
          }`}
          role={isError ? "alert" : "status"}
        >
          {message}
          {requiresSignIn && (
            <>
              {" "}
              <LoginDialogTrigger className="focus-visible:outline-2! focus-visible:outline-brand! focus-visible:outline-offset-[3px]!">
                Sign in
              </LoginDialogTrigger>
            </>
          )}
        </p>
      )}
    </>
  );
}

// A row scrolls sideways: a phone shows about two and a half cards (40vw each), a desktop
// about seven. Loading ten per row eagerly queued images nobody could see yet behind the
// ones that decide how fast the page looks ready; the rest load as the row is scrolled.
const EAGER_CARD_IMAGES = 4;

export function HostelRow({
  city,
  hostels,
  isAboveFold,
  accountRole,
  savedSlugs,
  favoriteStateReady,
  favoriteError,
  onFavoriteChange,
  seeAll,
}: {
  city: string;
  hostels: HostelListing[];
  isAboveFold: boolean;
  accountRole: BrowseAccountUser["role"] | null;
  savedSlugs: ReadonlySet<string>;
  favoriteStateReady: boolean;
  favoriteError: string | null;
  onFavoriteChange: (slug: string, saved: boolean) => void;
  /** The city's full list, offered when the city has more hostels than this row shows. */
  seeAll?: { href: string; count: number };
}) {
  const carouselRef = useRef<HTMLDivElement | null>(null);
  // Cards fade and slide into place when the row's hostels change (a new category, say).
  const [autoAnimateRef] = useAutoAnimate<HTMLDivElement>({ duration: 250 });
  const setCarouselRef = useCallback((node: HTMLDivElement | null) => {
    carouselRef.current = node;
    autoAnimateRef(node);
  }, [autoAnimateRef]);

  // Which way the row can still scroll. It starts as "at the first card, more to come" so the
  // server markup is sensible; the effect below measures the real row.
  const [scrollState, setScrollState] = useState({ canScrollLeft: false, canScrollRight: true });
  const updateScrollState = useCallback(() => {
    const carousel = carouselRef.current;
    if (!carousel) return;
    const next = {
      canScrollLeft: carousel.scrollLeft > 1,
      canScrollRight: carousel.scrollLeft + carousel.clientWidth < carousel.scrollWidth - 1,
    };
    setScrollState((current) =>
      current.canScrollLeft === next.canScrollLeft &&
      current.canScrollRight === next.canScrollRight
        ? current
        : next,
    );
  }, []);

  useEffect(() => {
    const carousel = carouselRef.current;
    if (!carousel) return;
    const frame = requestAnimationFrame(updateScrollState);
    carousel.addEventListener("scroll", updateScrollState, { passive: true });
    const observer =
      typeof ResizeObserver === "undefined" ? null : new ResizeObserver(updateScrollState);
    observer?.observe(carousel);
    return () => {
      cancelAnimationFrame(frame);
      carousel.removeEventListener("scroll", updateScrollState);
      observer?.disconnect();
    };
  }, [updateScrollState, hostels]);

  const arrowsUseful = scrollState.canScrollLeft || scrollState.canScrollRight;

  function scrollCarousel(direction: -1 | 1) {
    const carousel = carouselRef.current;
    if (!carousel) return;

    carousel.scrollBy({
      left: direction * carousel.clientWidth * 0.85,
      behavior: getScrollBehavior(),
    });
  }

  return (
    <section className="mb-7" aria-labelledby={`stays-${city}`}>
      <div className="mb-3 flex min-h-11 items-center justify-between gap-[18px]">
        <h2 className="m-0 min-w-0 text-title [@media(min-width:721px)]:text-headline font-bold leading-[1.43] tracking-0" id={`stays-${city}`}>
          Hostels in {city}
        </h2>
        <div className="flex flex-[0_0_auto] items-center gap-3">
          {seeAll ? (
            <Link
              aria-label={`Show all ${seeAll.count} hostels in ${city}`}
              className="inline-flex min-h-11 items-center gap-0.5 rounded-lg px-1 text-label font-semibold whitespace-nowrap text-ink no-underline underline-offset-4 hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand"
              href={seeAll.href}
            >
              {`Show all ${seeAll.count}`}
              <ChevronRight aria-hidden="true" size={16} />
            </Link>
          ) : null}
          {/* Nothing to scroll means no arrows, and phones swipe, so they never show there. */}
          <div
            className={`${arrowsUseful ? "flex" : "hidden"} flex-[0_0_auto] gap-2 [@media(hover:none)_and_(pointer:coarse)]:hidden`}
          >
            <button
              aria-disabled={!scrollState.canScrollLeft}
              aria-label={`Scroll ${city} listings left`}
              className="grid size-11 cursor-pointer place-items-center rounded-full border border-line bg-white text-ink shadow-[0_1px_2px_rgb(15_23_42/0.06)] transition-[background-color,border-color,box-shadow,translate] duration-150 hover:border-ink hover:bg-surface-muted active:translate-y-px active:bg-line active:shadow-none disabled:shadow-none disabled:active:translate-y-0 motion-reduce:transition-none motion-reduce:active:translate-y-0 aria-disabled:cursor-default aria-disabled:opacity-40 aria-disabled:hover:border-line aria-disabled:hover:bg-white aria-disabled:active:translate-y-0 aria-disabled:active:bg-white btn-secondary"
              onClick={() => scrollCarousel(-1)}
              type="button"
            >
              <ArrowLeft aria-hidden="true" size={16} />
            </button>
            <button
              aria-disabled={!scrollState.canScrollRight}
              aria-label={`Scroll ${city} listings right`}
              className="grid size-11 cursor-pointer place-items-center rounded-full border border-line bg-white text-ink shadow-[0_1px_2px_rgb(15_23_42/0.06)] transition-[background-color,border-color,box-shadow,translate] duration-150 hover:border-ink hover:bg-surface-muted active:translate-y-px active:bg-line active:shadow-none disabled:shadow-none disabled:active:translate-y-0 motion-reduce:transition-none motion-reduce:active:translate-y-0 aria-disabled:cursor-default aria-disabled:opacity-40 aria-disabled:hover:border-line aria-disabled:hover:bg-white aria-disabled:active:translate-y-0 aria-disabled:active:bg-white btn-secondary"
              onClick={() => scrollCarousel(1)}
              type="button"
            >
              <ArrowRight aria-hidden="true" size={16} />
            </button>
          </div>
        </div>
      </div>

      <div
        className={`hostel-carousel -mt-[6px] grid grid-flow-col ${hostelRowColumnsClassName} gap-[14px] overflow-x-auto overscroll-x-contain px-2 pt-[6px] pb-[10px] [scroll-padding-inline:8px] snap-x snap-mandatory [scrollbar-width:none] [@media(min-width:721px)_and_(max-width:1100px)]:auto-cols-[calc(24.39%_-_11.71px)] [@media(min-width:721px)_and_(max-width:1100px)]:gap-3 [@media(max-width:720px)]:auto-cols-[calc(50%_-_5px)] [@media(max-width:720px)]:gap-3 [@media(max-width:720px)]:ml-[-20px] [@media(max-width:720px)]:mr-[-20px] [@media(max-width:720px)]:px-0 [@media(max-width:720px)]:pl-[calc(4.545%_+_12.18px)] [@media(max-width:720px)]:pr-[calc(4.545%_+_12.18px)] [@media(max-width:720px)]:[scroll-padding-inline:calc(4.545%_+_10.36px)]`}
        ref={setCarouselRef}
        role="region"
        aria-label={`Hostel listings in ${city}`}
        tabIndex={0}
      >
        {hostels.map((hostel, index) => {
          const image = hostel.coverImage || hostel.images[0];

          return (
            <HostelCardMotion
              className="hostel-card @container/hostel-card relative min-w-0 snap-start overflow-visible border-0 rounded-none bg-transparent"
              key={hostel.id}
            >
              <HostelCardPress>
              <Link
                className="hostel-card-link group block min-w-0 rounded-[16px] text-inherit"
                href={`/hostels/${hostel.id}`}
              >
                <div className="hostel-card-image relative aspect-[1.05] overflow-hidden rounded-[16px] bg-brand-soft">
                  <HostelCardImageZoom>
                    <HostelCardImage
                      alt=""
                      className={hostelCardImageClassName}
                      loading={isAboveFold && index < EAGER_CARD_IMAGES ? "eager" : "lazy"}
                      sizes="(max-width: 720px) 40vw, (max-width: 1100px) 23vw, 12vw"
                      src={image}
                    />
                  </HostelCardImageZoom>
                  {hostel.gender ? (
                    <span className={`${hostelCardChipClassName} absolute top-2 left-2`}>
                      <span className="min-w-0 truncate">{hostelGenderBadgeLabel(hostel.gender)}</span>
                    </span>
                  ) : null}
                  {hostel.verified ? (
                    <span className={`${hostelCardChipClassName} absolute bottom-2 left-2`}>
                      <ShieldCheck aria-hidden="true" className="shrink-0 text-brand-dark" size={14} />
                      <span className="min-w-0 truncate">Verified</span>
                    </span>
                  ) : null}
                </div>
                <div className="hostel-card-details px-[2px] pt-2 pb-1 [@media(max-width:720px)]:px-0">
                  <h3
                    className="m-0 mb-[3px] min-h-[2.5em] overflow-hidden text-label font-semibold leading-[1.25] tracking-normal line-clamp-2"
                    id={`hostel-title-${hostel.id}`}
                    title={hostel.name}
                  >
                    {hostel.name}
                  </h3>
                  <p className="hostel-card-price m-0 mb-[5px] leading-[1.35] [font-family:var(--font-inter),_sans-serif]">
                    <span className="block overflow-hidden text-label font-semibold text-ellipsis whitespace-nowrap">
                      {`From PKR ${hostel.pricePerMonth.toLocaleString("en-PK")}`}
                    </span>
                    <span className="block text-meta font-[450] text-muted">
                      {HOSTEL_PRICE_UNIT_LABEL}
                    </span>
                  </p>
                  <div className="hostel-card-meta flex items-start justify-between gap-[7px] text-meta text-muted">
                    <span className="hostel-card-area min-w-0 flex-1 overflow-hidden line-clamp-2">
                      {hostel.area || hostel.city}
                    </span>
                    <span
                      aria-label={
                        hostel.reviewCount > 0
                          ? `Rated ${hostel.rating.toFixed(1)} out of 5`
                          : "No ratings yet"
                      }
                      className="hostel-card-rating inline-flex min-w-0 flex-[0_0_auto] items-center gap-1 font-semibold text-ink"
                      role="img"
                    >
                      {hostel.reviewCount > 0 ? (
                        <>
                          <Star
                            aria-hidden="true"
                            className="text-[#a66a18]"
                            size={14}
                            fill="currentColor"
                          />
                          {hostel.rating.toFixed(1)}
                        </>
                      ) : (
                        "New"
                      )}
                    </span>
                  </div>
                </div>
              </Link>
              </HostelCardPress>
              <HostelFavoriteControl
                accountRole={accountRole}
                favoriteError={favoriteError}
                favoriteStateReady={favoriteStateReady}
                isSaved={savedSlugs.has(hostel.slug)}
                onFavoriteChange={onFavoriteChange}
                hostel={hostel}
              />
            </HostelCardMotion>
          );
        })}
      </div>
    </section>
  );
}
