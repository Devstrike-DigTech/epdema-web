import Link from 'next/link';

import { Button } from '@/components/ui/button';
import { Eyebrow } from '@/components/brand';

/**
 * RSVP token unknown — beta users land here when forwarding a friend's
 * email link to themselves, or when the api revokes a token (extremely
 * rare today).
 */
export default function RsvpNotFound() {
  return (
    <main className="container-page flex min-h-[calc(100vh-4rem)] flex-col items-center justify-center px-6 py-16 text-center">
      <Eyebrow>RSVP</Eyebrow>
      <h1 className="mt-3 font-serif text-3xl text-ink md:text-4xl">
        We couldn&apos;t find this invitation.
      </h1>
      <p className="mt-3 max-w-md font-sans text-sm text-ink-muted">
        The link may have been forwarded or edited along the way. Ask the
        person hosting the event for the email they sent you.
      </p>
      <div className="mt-6">
        <Link href="/" className="contents">
          <Button variant="ghost">Learn about EPDEMA</Button>
        </Link>
      </div>
    </main>
  );
}
