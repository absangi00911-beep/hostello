import { Skeleton, SkeletonCard } from "@/components/ui/Skeleton";
import { siteCopy } from "@/lib/site-copy";

type PageSkeletonVariant = "grid" | "list" | "detail";

/** Card-shaped block used by the list and detail layouts. */
const blockClassName = "rounded-xl border border-line bg-surface";

function GridBody() {
  return (
    <div className="grid grid-cols-2 gap-x-[18px] gap-y-6 [@media(max-width:520px)]:grid-cols-[minmax(0,1fr)]">
      {Array.from({ length: 6 }, (_, index) => (
        <SkeletonCard key={index} />
      ))}
    </div>
  );
}

function ListBody() {
  return (
    <div className="grid gap-3">
      {Array.from({ length: 4 }, (_, index) => (
        <div className={`${blockClassName} flex items-center gap-4 p-4`} key={index}>
          <Skeleton className="h-16 w-16 flex-none rounded-lg" />
          <div className="grid min-w-0 flex-1 gap-2">
            <Skeleton className="h-4 w-2/5" />
            <Skeleton className="h-3 w-3/5" />
          </div>
        </div>
      ))}
    </div>
  );
}

function DetailBody() {
  return (
    <div className="grid gap-5">
      <Skeleton className="aspect-[2.2] w-full rounded-xl" />
      <div className="grid gap-3">
        <Skeleton className="h-6 w-1/2" />
        <Skeleton className="h-4 w-1/3" />
      </div>
      <div className={`${blockClassName} grid gap-3 p-5`}>
        <Skeleton className="h-4 w-full" />
        <Skeleton className="h-4 w-full" />
        <Skeleton className="h-4 w-2/3" />
      </div>
    </div>
  );
}

const bodies: Record<PageSkeletonVariant, () => React.JSX.Element> = {
  grid: GridBody,
  list: ListBody,
  detail: DetailBody,
};

/**
 * Route-level loading state shaped like the page that is about to appear.
 * Use it in `loading.tsx` for routes whose content has a predictable layout;
 * routes without one can keep the branded `PageLoading`.
 *
 * It announces the loading state once and hides the placeholder blocks from
 * assistive tech.
 */
export function PageSkeleton({ variant = "list" }: { variant?: PageSkeletonVariant }) {
  const Body = bodies[variant];
  return (
    <main
      aria-busy="true"
      className="mx-auto flex w-[min(1120px,calc(100%-40px))] flex-1 flex-col gap-6 py-10"
      id="main-content"
      role="status"
    >
      <p className="sr-only">{siteCopy.states.loading}</p>
      <div aria-hidden="true" className="grid gap-6">
        <Skeleton className="h-8 w-48" />
        <Body />
      </div>
    </main>
  );
}
