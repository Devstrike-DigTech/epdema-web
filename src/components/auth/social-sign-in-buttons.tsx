'use client';

import { useEffect, useState } from 'react';

import { signIn } from '@/lib/auth-client';
import { Button } from '@/components/ui/button';
import { useToast } from '@/components/toast-provider';

/**
 * Renders the social sign-in buttons (Google + Apple). Only the buttons for
 * providers the api has credentials for are rendered — the api advertises
 * available providers via `GET /api/auth/providers` (handled below), so the
 * UI doesn't show a button that would always 500 in dev.
 *
 * Mounted at the top of `/sign-in` and `/sign-up`. Triggers a full-page
 * redirect to the Better Auth OAuth flow via `signIn.social({ provider })`.
 */
interface Props {
  callbackURL: string;
}

interface AvailableProviders {
  google: boolean;
  apple: boolean;
}

export function SocialSignInButtons({ callbackURL }: Props) {
  const { toast } = useToast();
  const [providers, setProviders] = useState<AvailableProviders>({
    google: false,
    apple: false,
  });
  const [pending, setPending] = useState<'google' | 'apple' | null>(null);

  // Probe the api for which social providers it has credentials for. Returns
  // 404 in dev environments where no OAuth credentials are configured — that
  // case just leaves both flags false and the component renders null.
  useEffect(() => {
    const apiUrl = process.env.NEXT_PUBLIC_API_URL ?? 'http://localhost:3001';
    // `/api/auth/...` is a Better Auth catch-all; the api side mounts the
    // providers controller at `/api/auth-providers` to dodge the shadow.
    fetch(`${apiUrl}/api/auth-providers`, { credentials: 'include' })
      .then((r) => (r.ok ? r.json() : { google: false, apple: false }))
      .then((data: AvailableProviders) => setProviders(data))
      .catch(() => {
        /* network — leave buttons hidden */
      });
  }, []);

  async function go(provider: 'google' | 'apple') {
    setPending(provider);
    // Better Auth's OAuth callback runs on the API host and issues the
    // post-login redirect to `callbackURL` verbatim. A relative path like
    // `/dashboard` would resolve against the API origin (localhost:3001) and
    // 404 — so resolve it against the *web* origin to get an absolute URL.
    // (Already-absolute callbackURLs pass through unchanged.)
    const absoluteCallbackURL = new URL(callbackURL, window.location.origin).toString();
    const { error } = await signIn.social({ provider, callbackURL: absoluteCallbackURL });
    if (error) {
      setPending(null);
      toast.error(
        `Could not start ${provider === 'google' ? 'Google' : 'Apple'} sign-in`,
        error.message,
      );
    }
    // success → Better Auth redirects the browser; no need to clear pending.
  }

  const anyEnabled = providers.google || providers.apple;
  if (!anyEnabled) return null;

  return (
    <div className="space-y-3">
      {providers.google && (
        <Button
          type="button"
          variant="secondary"
          fullWidth
          onClick={() => go('google')}
          loading={pending === 'google'}
          disabled={!!pending}
        >
          <GoogleGlyph className="h-4 w-4" />
          Continue with Google
        </Button>
      )}
      {providers.apple && (
        <Button
          type="button"
          variant="secondary"
          fullWidth
          onClick={() => go('apple')}
          loading={pending === 'apple'}
          disabled={!!pending}
        >
          <AppleGlyph className="h-4 w-4" />
          Continue with Apple
        </Button>
      )}
      <div
        className="relative my-2 flex items-center text-xs font-sans uppercase tracking-wider text-ink-muted"
        aria-hidden
      >
        <span className="flex-1 border-t border-rule" />
        <span className="px-3">or</span>
        <span className="flex-1 border-t border-rule" />
      </div>
    </div>
  );
}

/** Multicolor Google G — embedded SVG (no extra dependency). */
function GoogleGlyph({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 18 18" className={className} aria-hidden>
      <path
        fill="#4285F4"
        d="M17.64 9.205c0-.638-.057-1.252-.164-1.84H9v3.481h4.844a4.14 4.14 0 0 1-1.796 2.716v2.258h2.908c1.702-1.566 2.684-3.875 2.684-6.615z"
      />
      <path
        fill="#34A853"
        d="M9 18c2.43 0 4.467-.806 5.956-2.18l-2.908-2.258c-.806.54-1.837.86-3.048.86-2.344 0-4.328-1.583-5.036-3.71H.957v2.332A8.997 8.997 0 0 0 9 18z"
      />
      <path
        fill="#FBBC05"
        d="M3.964 10.71A5.41 5.41 0 0 1 3.682 9c0-.593.102-1.17.282-1.71V4.958H.957A8.996 8.996 0 0 0 0 9c0 1.452.348 2.827.957 4.042l3.007-2.332z"
      />
      <path
        fill="#EA4335"
        d="M9 3.58c1.321 0 2.508.454 3.44 1.345l2.582-2.58C13.463.891 11.426 0 9 0A8.997 8.997 0 0 0 .957 4.958L3.964 7.29C4.672 5.163 6.656 3.58 9 3.58z"
      />
    </svg>
  );
}

/** Apple logo monochrome. */
function AppleGlyph({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 16 16" className={className} aria-hidden>
      <path
        fill="currentColor"
        d="M11.182 8.452c-.014-1.434 1.171-2.123 1.225-2.156-.667-.974-1.704-1.108-2.073-1.123-.881-.089-1.722.518-2.169.518-.448 0-1.137-.505-1.871-.49-.962.014-1.853.559-2.347 1.42-1 1.736-.256 4.305.722 5.713.478.688 1.046 1.46 1.79 1.432.72-.028.992-.466 1.86-.466.87 0 1.118.466 1.873.452.776-.014 1.265-.701 1.738-1.39.547-.797.771-1.572.785-1.612-.018-.007-1.51-.581-1.523-2.298zM9.69 4.328c.394-.476.66-1.137.587-1.795-.567.023-1.255.378-1.662.85-.366.42-.687 1.095-.6 1.737.633.049 1.281-.318 1.675-.792z"
      />
    </svg>
  );
}
