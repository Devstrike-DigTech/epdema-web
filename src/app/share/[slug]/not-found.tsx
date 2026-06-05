import Link from 'next/link';

import { Button } from '@/components/ui/button';
import { Eyebrow } from '@/components/brand';

/**
 * Triggers on /share/<slug> when:
 *   - The slug doesn't exist
 *   - The event was unpublished
 *   - The event was archived
 *
 * Public route — no "sign in" CTA, just a way back to the EPDEMA marketing
 * site (eventually) and an apology. Beta users will mostly land here from
 * stale links forwarded over messaging.
 */
export default function ShareNotFound() {
  return (
    <main className="container-page flex min-h-[calc(100vh-4rem)] flex-col items-center justify-center px-6 py-16 text-center">
      <Eyebrow>Share link</Eyebrow>
      <h1 className="mt-3 font-serif text-3xl text-ink md:text-4xl">
        This plan isn&apos;t available.
      </h1>
      <p className="mt-3 max-w-md font-sans text-sm text-ink-muted">
        The host may have unpublished it, or the link may have changed. Ask
        them for the latest URL — published EPDEMA plans always live at
        epdema.com/share/&lt;slug&gt;.
      </p>
      <div className="mt-6">
        <Link href="/" className="contents">
          <Button variant="secondary">Learn about EPDEMA</Button>
        </Link>
      </div>
    </main>
  );
}
