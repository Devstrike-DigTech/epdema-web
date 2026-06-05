import Link from 'next/link';

import { Button } from '@/components/ui/button';
import { Eyebrow } from '@/components/brand';

/**
 * Branded 404. Triggers when:
 *   - The user navigates to a path that has no matching segment
 *   - A page calls `notFound()` (Next.js helper)
 *
 * No "what were you looking for?" recovery — most 404s in beta will be from
 * stale share links or copy-paste typos; offering "go home" is clearest.
 */
export default function NotFound() {
  return (
    <main className="container-page flex min-h-[calc(100vh-4rem)] flex-col items-center justify-center px-6 py-16 text-center">
      <Eyebrow>404</Eyebrow>
      <h1 className="mt-3 font-serif text-3xl text-ink md:text-4xl">
        We couldn&apos;t find that page.
      </h1>
      <p className="mt-3 max-w-md font-sans text-sm text-ink-muted">
        The link might be stale, or the page may have been moved. Try the
        dashboard, or head back to where you came from.
      </p>
      <div className="mt-6 flex gap-3">
        <Link href="/" className="contents">
          <Button>Home</Button>
        </Link>
        <Link href="/dashboard" className="contents">
          <Button variant="ghost">Dashboard</Button>
        </Link>
      </div>
    </main>
  );
}
