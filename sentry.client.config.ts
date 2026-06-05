/**
 * Sentry — client (browser) bundle.
 * Loaded by `instrumentation-client.ts` on the client side.
 *
 * No-op when `NEXT_PUBLIC_SENTRY_DSN` is empty (dev default) — keeps the
 * dev experience quiet and avoids spam events from devs hot-reloading.
 */
import * as Sentry from '@sentry/nextjs';

const dsn = process.env.NEXT_PUBLIC_SENTRY_DSN;
if (dsn) {
  Sentry.init({
    dsn,
    environment: process.env.NODE_ENV ?? 'development',
    // Stable release identifier. CI will swap to git sha in Phase 10.
    release: process.env.NEXT_PUBLIC_SENTRY_RELEASE ?? 'epdema-web@0.1.0',
    // 100% errors in dev/beta, scale back when volume justifies it.
    sampleRate: 1.0,
    // Tracing off for the private beta — adds bundle weight + perf overhead
    // without paying off until we have meaningful traffic.
    tracesSampleRate: 0,
    // Session replay also off — privacy-sensitive for an RSVP product.
    replaysSessionSampleRate: 0,
    replaysOnErrorSampleRate: 0,
    // Drop the noisy "expected" cases:
    //   - chunk load errors during a deploy
    //   - resize observer loop limit exceeded (a known browser bug)
    ignoreErrors: [
      'ChunkLoadError',
      'ResizeObserver loop limit exceeded',
      'ResizeObserver loop completed with undelivered notifications',
    ],
  });
}
