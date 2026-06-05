import { Skeleton } from '@/components/ui/skeleton';

/**
 * Event detail skeleton — eyebrow + title + meta row + a "publish/sharing"
 * panel placeholder + an action strip. Matches the structure of the real
 * page so paint-on-paint is invisible.
 */
export default function EventDetailLoading() {
  return (
    <main className="container-page px-6 py-10">
      <div className="space-y-3">
        <Skeleton className="h-5 w-24" />
        <Skeleton className="h-10 w-3/4" />
        <div className="flex flex-wrap gap-3 pt-1">
          <Skeleton className="h-5 w-28" />
          <Skeleton className="h-5 w-32" />
          <Skeleton className="h-5 w-20 rounded-full" />
        </div>
      </div>

      {/* Publish / sharing panel placeholder */}
      <div className="mt-8 rounded-md border border-rule bg-bg p-5">
        <Skeleton className="h-5 w-40" />
        <Skeleton className="mt-3 h-4 w-full" />
        <Skeleton className="mt-2 h-4 w-5/6" />
        <div className="mt-4 flex gap-3">
          <Skeleton className="h-10 w-32" />
          <Skeleton className="h-10 w-28" />
        </div>
      </div>

      {/* Action row */}
      <div className="mt-6 flex flex-wrap gap-3">
        <Skeleton className="h-10 w-36" />
        <Skeleton className="h-10 w-32" />
        <Skeleton className="h-10 w-28" />
      </div>
    </main>
  );
}
