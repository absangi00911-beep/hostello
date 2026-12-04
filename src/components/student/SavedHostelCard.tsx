import Link from "next/link";
import type { ReactNode } from "react";
import { Star } from "@/components/icons/HostelloIcons";
import { HostelCardImage } from "@/components/HostelCardImage";
import { hostelCardImageClassName } from "@/components/hostel-card-styles";
import type { HostelListing } from "@/components/home/HostelRow";
import {
  HostelCardImageZoom,
  HostelCardMotion,
} from "@/components/home/HostelCardMotion";
import { formatPkr } from "./kit";

/**
 * A saved hostel as a compact card: photo, name, area, price and rating.
 * The whole card opens the hostel; anything passed as `footer` (such as a
 * Remove button) sits above that link and keeps its own click target.
 */
export function SavedHostelCard({
  dimmed = false,
  footer,
  hostel,
  sizes = "(max-width: 720px) 70vw, (max-width: 1100px) 30vw, 22vw",
}: {
  dimmed?: boolean;
  footer?: ReactNode;
  hostel: HostelListing;
  sizes?: string;
}) {
  const image = hostel.coverImage || hostel.images[0];
  const rated = hostel.reviewCount > 0;

  return (
    <HostelCardMotion
      className={`group relative flex min-w-0 flex-col overflow-hidden rounded-xl border border-line bg-surface transition-opacity ${
        dimmed ? "opacity-70" : ""
      }`}
    >
      <div className="relative aspect-[4/3] overflow-hidden bg-brand-soft">
        <HostelCardImageZoom>
          <HostelCardImage
            alt=""
            className={hostelCardImageClassName}
            sizes={sizes}
            src={image}
          />
        </HostelCardImageZoom>
      </div>
      <div className="grid flex-1 content-start gap-0.5 p-3">
        <h3 className="m-0 line-clamp-2 text-label leading-5 font-semibold text-ink">
          <Link
            className="no-underline after:absolute after:inset-0 after:content-[''] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand"
            href={`/hostels/${hostel.slug}`}
          >
            {hostel.name}
          </Link>
        </h3>
        <p className="m-0 flex min-w-0 items-center justify-between gap-2 text-meta text-muted">
          <span className="min-w-0 truncate">{hostel.area || hostel.city}</span>
          <span
            aria-label={rated ? `Rated ${hostel.rating.toFixed(1)} out of 5` : "No ratings yet"}
            className="inline-flex flex-none items-center gap-1 font-semibold text-ink"
            role="img"
          >
            {rated ? (
              <>
                <Star aria-hidden="true" className="text-warn-ink" fill="currentColor" size={12} />
                {hostel.rating.toFixed(1)}
              </>
            ) : (
              "New"
            )}
          </span>
        </p>
        <p className="m-0 mt-1.5 text-label font-semibold tabular-nums text-ink">
          {formatPkr(hostel.pricePerMonth)}
          <span className="text-meta font-normal text-muted"> / month</span>
        </p>
      </div>
      {footer ? <div className="relative z-10 border-t border-line">{footer}</div> : null}
    </HostelCardMotion>
  );
}
