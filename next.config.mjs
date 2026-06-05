import { withSentryConfig } from '@sentry/nextjs';
import withBundleAnalyzerInit from '@next/bundle-analyzer';

const withBundleAnalyzer = withBundleAnalyzerInit({
  enabled: process.env.ANALYZE === 'true',
  // Default opens both client + server reports; we just want client by
  // default since that's the user-facing bundle.
  openAnalyzer: true,
});

/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  poweredByHeader: false,

  // Security headers — production gets stricter via Cloudflare in front
  async headers() {
    return [
      {
        source: '/(.*)',
        headers: [
          { key: 'X-Content-Type-Options', value: 'nosniff' },
          { key: 'X-Frame-Options', value: 'DENY' },
          { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
          { key: 'Permissions-Policy', value: 'camera=(), microphone=(), geolocation=(self)' },
        ],
      },
    ];
  },

  // Allow Better Auth bearer tokens to flow on local dev
  experimental: {
    serverActions: { bodySizeLimit: '2mb' },
  },
};

/**
 * Wrap with the Sentry Next.js build plugin so source maps are uploaded on
 * `pnpm build` when the auth token is present. In dev (no token) the plugin
 * no-ops and the SDK still works via the instrumentation files.
 *
 * Source-map upload needs `SENTRY_AUTH_TOKEN` + `SENTRY_ORG` +
 * `SENTRY_PROJECT` at build time — wired in Phase 10 CI. Without them the
 * SDK captures events fine; they're just less readable (no symbolication).
 */
const sentryOptions = {
  silent: !process.env.SENTRY_AUTH_TOKEN,
  org: process.env.SENTRY_ORG,
  project: process.env.SENTRY_PROJECT,
  widenClientFileUpload: true,
  hideSourceMaps: true,
  // `disableLogger` was deprecated in @sentry/nextjs 10; replaced by the
  // webpack-level treeshake hint below.
  webpack: {
    treeshake: {
      // Drop SDK debug-logging code in client bundles. Saves a few kB and
      // hides internal-only messages from end users.
      removeDebugLogging: true,
    },
  },
};

export default withSentryConfig(withBundleAnalyzer(nextConfig), sentryOptions);
