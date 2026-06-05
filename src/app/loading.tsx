import { Skeleton } from '@/components/ui/skeleton';

/**
 * Root loading shell — shown during initial route-segment streaming before
 * the page itself paints. Intentionally low-key (one card-shaped block)
 * because the route segments below this can ship richer per-route skeletons.
 */
export default function RootLoading() {
  return (
    <main className="container-page px-6 py-12">
      <div className="mx-auto max-w-2xl space-y-3">
        <Skeleton className="h-6 w-32" />
        <Skeleton className="h-10 w-3/4" />
        <Skeleton className="h-4 w-full" />
        <Skeleton className="h-4 w-5/6" />
      </div>
    </main>
  );
}
