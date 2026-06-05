/**
 * Sentry — Next.js Edge runtime (middleware, edge route handlers).
 * Loaded by `instrumentation.ts`'s `register()` when `NEXT_RUNTIME === 'edge'`.
 *
 * We don't run anything on the edge today, but the Sentry Next.js SDK
 * expects this file to exist when the Sentry build plugin is enabled.
 */
import * as Sentry from '@sentry/nextjs';

const dsn = process.env.SENTRY_DSN;
if (dsn) {
  Sentry.init({
    dsn,
    environment: process.env.NODE_ENV ?? 'development',
    release: process.env.SENTRY_RELEASE ?? 'epdema-web@0.1.0',
    sampleRate: 1.0,
    tracesSampleRate: 0,
  });
}
