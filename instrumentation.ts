/**
 * Next.js 15 instrumentation hook — runs once per server runtime at start.
 * Picks the right Sentry config for whichever runtime Vercel/Node ships.
 *
 * Client-side init lives in `instrumentation-client.ts` (Next.js convention).
 */
export async function register() {
  if (process.env.NEXT_RUNTIME === 'nodejs') {
    await import('./sentry.server.config');
  }
  if (process.env.NEXT_RUNTIME === 'edge') {
    await import('./sentry.edge.config');
  }
}

/**
 * Server-side error capture for App Router. The framework calls this for
 * errors thrown in server components, route handlers, layouts, etc.
 */
export { captureRequestError as onRequestError } from '@sentry/nextjs';
