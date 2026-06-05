import { createAuthClient } from 'better-auth/react';
import { magicLinkClient, organizationClient, twoFactorClient } from 'better-auth/client/plugins';

/**
 * Browser-side Better Auth client.
 *
 * Points at the NestJS API (where Better Auth is mounted at /api/auth/*).
 * Cookies are written to the API origin; for local dev the API is on
 * localhost:3001 and the web is on localhost:3000 — Better Auth handles
 * cross-origin cookie setup via the `trustedOrigins` config on the server.
 */
export const authClient = createAuthClient({
  baseURL: process.env.NEXT_PUBLIC_API_URL ?? 'http://localhost:3001',
  plugins: [magicLinkClient(), organizationClient(), twoFactorClient()],
});

export const { signIn, signUp, signOut, useSession, getSession } = authClient;
