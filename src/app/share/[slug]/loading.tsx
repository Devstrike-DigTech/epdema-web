import { Skeleton } from '@/components/ui/skeleton';

/**
 * Public share page skeleton — wide hero, date row, then a list of "decision"
 * rows (segment-type icon + summary). The shape mirrors the real page so the
 * paint-on-paint flicker is invisible.
 */
export default function ShareLoading() {
  return (
    <main className="container-page px-6 py-12">
      <div className="mx-auto max-w-2xl">
        {/* Hero */}
        <Skeleton className="h-5 w-32" />
        <Skeleton className="mt-3 h-11 w-3/4" />
        <Skeleton className="mt-3 h-5 w-1/2" />
        <Skeleton className="mt-2 h-4 w-40" />

        {/* Decisions */}
        <div className="mt-12 space-y-6">
          {[0, 1, 2, 3].map((i) => (
            <div key={i} className="flex gap-4">
              <Skeleton className="mt-1 h-10 w-10 flex-shrink-0 rounded-full" />
              <div className="flex-1 space-y-2">
                <Skeleton className="h-5 w-2/3" />
                <Skeleton className="h-4 w-full" />
                <Skeleton className="h-4 w-4/5" />
              </div>
            </div>
          ))}
        </div>

        {/* Footer actions */}
        <div className="mt-12 flex gap-3">
          <Skeleton className="h-10 w-40" />
          <Skeleton className="h-10 w-32" />
        </div>
      </div>
    </main>
  );
}
