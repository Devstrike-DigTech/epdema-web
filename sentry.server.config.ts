/**
 * Sentry — Next.js server runtime (Node.js, App Router).
 * Loaded by `instrumentation.ts`'s `register()` when `NEXT_RUNTIME === 'nodejs'`.
 *
 * Mirrors the api's Sentry config so server-component errors + route-handler
 * exceptions all funnel into the same project. The api owns its own SDK init.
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
