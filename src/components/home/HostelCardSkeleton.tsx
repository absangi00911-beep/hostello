import { Skeleton } from "@/components/ui/Skeleton";

/**
 * Placeholder for one hostel card, matching the real card box for box: the 1.05 photo, a
 * two-line title, the PKR monthly price, and the area / rating line. Hidden from assistive
 * tech; the container announces the loading state once.
 */
export function HostelCardSkeleton() {
  return (
    <div aria-hidden="true" className="min-w-0">
      <Skeleton className="aspect-[1.05] rounded-[16px]" />
      <div className="px-[2px] pt-2 pb-1 [@media(max-width:720px)]:px-0">
        <Skeleton className="mb-[3px] h-3.5 w-[85%]" />
        <Skeleton className="mb-[10px] h-3.5 w-[55%]" />
        <Skeleton className="mb-[8px] h-4 w-2/5" />
        <div className="flex items-center justify-between gap-[7px]">
          <Skeleton className="h-3 w-1/3" />
          <Skeleton className="h-3 w-9" />
        </div>
      </div>
    </div>
  );
}

/** A responsive grid of card skeletons for the search results page. */
export function HostelCardSkeletonGrid({
  count = 8,
  className = "grid grid-cols-[repeat(auto-fill,minmax(min(100%,220px),1fr))] gap-x-4 gap-y-7",
}: {
  count?: number;
  className?: string;
}) {
  return (
    <div className={className}>
      {Array.from({ length: count }, (_, index) => (
        <HostelCardSkeleton key={index} />
      ))}
    </div>
  );
}

/** One city row of skeletons: a heading bar and a row of cards, sized like the real carousel. */
export function HostelRowSkeleton({ count = 7 }: { count?: number }) {
  return (
    <div aria-hidden="true" className="mb-7">
      <div className="mb-3 flex min-h-11 items-center">
        <Skeleton className="h-6 w-48" />
      </div>
      <div className="grid grid-flow-col auto-cols-[calc(14.085%_-_13.8px)] gap-[14px] overflow-hidden px-2 pb-[10px] [@media(min-width:721px)_and_(max-width:1100px)]:auto-cols-[calc(24.39%_-_11.71px)] [@media(min-width:721px)_and_(max-width:1100px)]:gap-3 [@media(max-width:720px)]:auto-cols-[calc(50%_-_5px)] [@media(max-width:720px)]:gap-3 [@media(max-width:720px)]:px-0">
        {Array.from({ length: count }, (_, index) => (
          <HostelCardSkeleton key={index} />
        ))}
      </div>
    </div>
  );
}

/** The home page's loading state: two skeleton rows, announced once as "Finding stays…". */
export function HostelHomeSkeleton() {
  return (
    <div role="status">
      <span className="sr-only">Finding stays…</span>
      <HostelRowSkeleton />
      <HostelRowSkeleton />
    </div>
  );
}
