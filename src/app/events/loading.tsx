import { Skeleton } from '@/components/ui/skeleton';
import { Eyebrow } from '@/components/brand';

/**
 * Events list skeleton — mirrors the actual rendered shape (eyebrow + header
 * + grid of EventCard blocks) so the layout doesn't jump when real data
 * lands. Three cards is a visual hint that something IS there to land — fewer
 * looks like "no events yet" mid-load.
 */
export default function EventsLoading() {
  return (
    <main className="container-page px-6 py-10">
      <div className="mb-6 flex items-end justify-between">
        <div className="space-y-2">
          <Eyebrow>Your events</Eyebrow>
          <Skeleton className="h-9 w-56" />
        </div>
        <Skeleton className="h-10 w-36" />
      </div>
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
        {[0, 1, 2].map((i) => (
          <EventCardSkeleton key={i} />
        ))}
      </div>
    </main>
  );
}

function EventCardSkeleton() {
  return (
    <div className="rounded-md border border-rule bg-bg p-5">
      <div className="flex items-start justify-between gap-3">
        <Skeleton className="h-5 w-3/4" />
        <Skeleton className="h-5 w-12 rounded-full" />
      </div>
      <Skeleton className="mt-2 h-4 w-2/3" />
      <Skeleton className="mt-4 h-3 w-1/3" />
    </div>
  );
}
