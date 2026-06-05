/**
 * Client-side instrumentation hook — Next.js 15 runs this on every browser
 * page load. We use it to init Sentry with the public DSN and to instrument
 * App Router navigations.
 */
import * as Sentry from '@sentry/nextjs';

import './sentry.client.config';

/**
 * Tells the Sentry SDK about App Router navigations so the active transaction
 * tracks the right URL. Without this, page transitions look like they happen
 * inside the previous route's span. Free even with tracing off — the hook
 * just no-ops then.
 */
export const onRouterTransitionStart = Sentry.captureRouterTransitionStart;
