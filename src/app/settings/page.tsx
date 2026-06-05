'use client';

/**
 * Phase 7·F — settings landing. For now the only knob is
 * `ratingVisible`; over time this is where account-level controls land
 * (notifications, language, password change reset link, etc.). Lives at
 * `/settings` so the dashboard CTA can deep-link.
 */

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { ArrowLeft } from 'lucide-react';

import { api, ApiError } from '@/lib/api-client';
import { Eyebrow } from '@/components/brand';
import { Skeleton } from '@/components/ui/skeleton';
import { FormErrorBanner } from '@/components/ui/form-error';
import { RatingVisibilityToggle } from '@/components/reviews/rating-visibility-toggle';
import { RatingBadge } from '@/components/reviews/rating-badge';

interface MeResponse {
  id: string;
  email: string;
  name: string | null;
  profile: {
    displayName: string | null;
    ratingVisible: boolean;
    ratingAvg: string | null;
    ratingCount: number;
  };
}

export default function SettingsPage() {
  const [me, setMe] = useState<MeResponse | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    void (async () => {
      try {
        const r = await api<MeResponse>('/users/me');
        setMe(r);
      } catch (err) {
        setError(err instanceof ApiError ? err.message : 'Failed to load settings.');
      }
    })();
  }, []);

  return (
    <div className="space-y-8">
      <Link
        href="/dashboard"
        className="link inline-flex items-center gap-1 font-sans text-sm"
      >
        <ArrowLeft className="h-4 w-4" /> Back to dashboard
      </Link>

      <header>
        <Eyebrow>Settings</Eyebrow>
        <h1 className="font-sans text-4xl font-bold tracking-tight">Account & privacy</h1>
        <p className="mt-3 max-w-2xl font-serif text-md text-ink-soft">
          Control what shows up on your public share pages. Planning members of
          your events always see the same information regardless of these toggles.
        </p>
      </header>

      {error && <FormErrorBanner>{error}</FormErrorBanner>}

      {!me ? (
        <div className="space-y-4">
          <Skeleton className="h-40 w-full" />
          <Skeleton className="h-40 w-full" />
        </div>
      ) : (
        <div className="space-y-6">
          {/* Quick view of the current rating for context */}
          {me.profile.ratingCount > 0 && (
            <div className="rounded-md border border-rule bg-bg-soft p-4">
              <p className="font-sans text-xs uppercase tracking-[0.14em] text-ink-muted">
                Your current rating
              </p>
              <div className="mt-2">
                <RatingBadge
                  size="large"
                  avg={me.profile.ratingAvg ?? null}
                  count={me.profile.ratingCount}
                  showEmpty
                />
              </div>
            </div>
          )}

          <RatingVisibilityToggle
            initialValue={me.profile.ratingVisible}
            onChanged={(next) =>
              setMe((prev) =>
                prev
                  ? { ...prev, profile: { ...prev.profile, ratingVisible: next } }
                  : prev,
              )
            }
          />
        </div>
      )}
    </div>
  );
}
