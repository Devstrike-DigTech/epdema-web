'use client';

import { useEffect } from 'react';
import * as Sentry from '@sentry/nextjs';

import { Button } from '@/components/ui/button';

/**
 * App-Router error boundary. Triggers on uncaught exceptions inside any
 * route segment under (or including) `/`. Logs to Sentry on mount so the
 * error reaches our observability before the user has a chance to click
 * away.
 *
 * Next.js passes an `Error` object with an optional `digest` — that's the
 * id Next uses to associate the client-side render error with the
 * server-side log. Surface it so a beta tester can paste it back to us.
 */
export default function ErrorBoundary({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    Sentry.captureException(error);
  }, [error]);

  return (
    <main className="mx-auto flex min-h-[calc(100vh-4rem)] max-w-md flex-col items-center justify-center px-6 py-12 text-center">
      <h1 className="font-serif text-3xl text-ink">Something went wrong</h1>
      <p className="mt-3 font-sans text-sm text-ink-muted">
        We&apos;ve been notified. Try again in a moment, or refresh the page.
      </p>
      {error.digest && (
        <p className="mt-3 select-text font-mono text-xs text-ink-muted">
          ref: {error.digest}
        </p>
      )}
      <div className="mt-6 flex gap-3">
        <Button variant="secondary" onClick={() => reset()}>
          Try again
        </Button>
        <Button variant="ghost" onClick={() => (window.location.href = '/')}>
          Home
        </Button>
      </div>
    </main>
  );
}
