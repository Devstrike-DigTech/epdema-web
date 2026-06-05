import Link from 'next/link';

import { Button } from '@/components/ui/button';
import { Eyebrow } from '@/components/brand';

/**
 * Triggers when /events/:id either doesn't exist or the signed-in user
 * isn't a planning member. The api returns 404 in both cases (deliberate
 * — we don't disclose "event exists but you can't see it"). Same screen
 * for both — clearer than two slightly-different copies and more secure.
 */
export default function EventNotFound() {
  return (
    <main className="container-page flex min-h-[calc(100vh-4rem)] flex-col items-center justify-center px-6 py-16 text-center">
      <Eyebrow>Event</Eyebrow>
      <h1 className="mt-3 font-serif text-3xl text-ink md:text-4xl">
        We couldn&apos;t find that event.
      </h1>
      <p className="mt-3 max-w-md font-sans text-sm text-ink-muted">
        It may have been deleted, or the planning members list may have
        changed. Check the URL — or head back to your events.
      </p>
      <div className="mt-6 flex gap-3">
        <Link href="/events" className="contents">
          <Button>Your events</Button>
        </Link>
        <Link href="/dashboard" className="contents">
          <Button variant="ghost">Dashboard</Button>
        </Link>
      </div>
    </main>
  );
}
