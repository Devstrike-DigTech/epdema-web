'use client';

import { useEffect } from 'react';
import * as Sentry from '@sentry/nextjs';

/**
 * Last-resort boundary — catches errors thrown in the root layout itself
 * (e.g. theme provider broke). Below this point we have NO access to layout
 * UI, so the markup is intentionally minimal and ships its own <html>/<body>.
 *
 * Reaching this means something fundamental crashed. We send to Sentry and
 * give the user a refresh button — there's no useful UX recovery from here.
 */
export default function GlobalError({
  error,
}: {
  error: Error & { digest?: string };
}) {
  useEffect(() => {
    Sentry.captureException(error);
  }, [error]);

  return (
    <html lang="en">
      <body
        style={{
          margin: 0,
          padding: '4rem 1.5rem',
          fontFamily: 'system-ui, -apple-system, sans-serif',
          background: '#FAF7F2',
          color: '#1F1B2B',
          textAlign: 'center',
        }}
      >
        <h1 style={{ fontSize: '1.5rem', fontWeight: 600 }}>EPDEMA is down</h1>
        <p style={{ opacity: 0.7, marginTop: '0.75rem' }}>
          Refresh to try again. We&apos;ve been notified.
        </p>
        {error.digest && (
          <p
            style={{
              marginTop: '0.75rem',
              fontFamily: 'monospace',
              fontSize: '0.75rem',
              opacity: 0.6,
            }}
          >
            ref: {error.digest}
          </p>
        )}
      </body>
    </html>
  );
}
