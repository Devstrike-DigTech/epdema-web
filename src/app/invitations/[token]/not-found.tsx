import Link from 'next/link';

import { Button } from '@/components/ui/button';
import { Eyebrow } from '@/components/brand';

/**
 * Invitation token lookup failure — wrong, expired, or already-used token.
 * The invitations flow page handles "expired" + "revoked" + "already
 * accepted" inline, so this route only fires for tokens the api straight
 * rejects (404).
 */
export default function InvitationNotFound() {
  return (
    <main className="container-page flex min-h-[calc(100vh-4rem)] flex-col items-center justify-center px-6 py-16 text-center">
      <Eyebrow>Invitation</Eyebrow>
      <h1 className="mt-3 font-serif text-3xl text-ink md:text-4xl">
        Invitation not found.
      </h1>
      <p className="mt-3 max-w-md font-sans text-sm text-ink-muted">
        The link may have been revoked, expired, or already used. Ask the
        person who invited you for a fresh link.
      </p>
      <div className="mt-6">
        <Link href="/sign-in" className="contents">
          <Button variant="ghost">Sign in instead</Button>
        </Link>
      </div>
    </main>
  );
}
