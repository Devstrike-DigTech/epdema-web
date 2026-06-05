'use client';

import { useEffect, useState } from 'react';
import { ArrowLeft, ArrowRight, Users, Mail, AlertTriangle } from 'lucide-react';

import { api, ApiError } from '@/lib/api-client';
import type { Tier, TierSlug, TierFeatures } from '@/lib/api-types';
import { formatNaira } from '@/lib/format';
import { Button } from '@/components/ui/button';
import { RadioCard } from '@/components/ui/radio-card';
import { Skeleton } from '@/components/ui/skeleton';
import { ErrorBoundary } from '@/components/error-boundary';

interface StepTierProps {
  selectedTier: TierSlug | null;
  onSelect: (slug: TierSlug) => void;
  onBack: () => void;
  onNext: () => void;
}

export function StepTier({ selectedTier, onSelect, onBack, onNext }: StepTierProps) {
  const [tiers, setTiers] = useState<Tier[] | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    void (async () => {
      try {
        const t = await api<Tier[]>('/tiers');
        // eslint-disable-next-line no-console
        console.log('[StepTier] received tiers:', t);
        setTiers(t);
        if (Array.isArray(t) && t.length === 0) {
          setError(
            "No tiers configured. The catalog is seeded by `pnpm db:seed` — run it inside the api container.",
          );
        }
      } catch (err) {
        // eslint-disable-next-line no-console
        console.error('GET /tiers failed', err);
        setError(
          err instanceof ApiError
            ? `Couldn't load tiers (${err.status}): ${err.message}`
            : "Couldn't load tiers. Check the API is up at NEXT_PUBLIC_API_URL.",
        );
      }
    })();
  }, []);

  return (
    <div className="space-y-7">
      {error ? (
        <ErrorBanner message={error} />
      ) : tiers === null ? (
        <div className="space-y-3">
          {Array.from({ length: 5 }).map((_, i) => (
            <Skeleton key={i} className="h-32" />
          ))}
        </div>
      ) : tiers.length === 0 ? (
        <ErrorBanner message="No tiers available. Re-run the seed: `docker compose exec api pnpm db:seed`." />
      ) : (
        <div className="space-y-3">
          {tiers.map((tier) => (
            <ErrorBoundary
              key={tier.slug}
              fallback={(err) => (
                <div className="rounded-md border border-danger/30 bg-danger/5 p-4 font-sans text-sm text-danger">
                  Couldn't render <strong>{tier.slug}</strong>: {err.message}
                </div>
              )}
            >
              <RadioCard
                selected={selectedTier === tier.slug}
                onSelect={() => onSelect(tier.slug)}
              >
                <TierCardBody tier={tier} />
              </RadioCard>
            </ErrorBoundary>
          ))}
        </div>
      )}

      <div className="flex justify-between pt-2">
        <Button variant="ghost" size="lg" onClick={onBack}>
          <ArrowLeft className="h-4 w-4" /> Back
        </Button>
        <Button size="lg" onClick={onNext} disabled={!selectedTier}>
          Continue <ArrowRight className="h-4 w-4" />
        </Button>
      </div>
    </div>
  );
}

function ErrorBanner({ message }: { message: string }) {
  return (
    <div className="flex items-start gap-3 rounded-md border border-warning/30 bg-warning/5 px-4 py-3">
      <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-warning" aria-hidden />
      <p className="font-sans text-sm text-ink-soft">{message}</p>
    </div>
  );
}

function TierCardBody({ tier }: { tier: Tier }) {
  const isFree = tier.amountMinor === '0';
  // Defensive: feature_template should always be set by the seed, but guard
  // anyway so a malformed row doesn't blank the whole step.
  const features: TierFeatures = tier.featureTemplate ?? {};
  const maxPlanning = features.planning?.maxMembers;
  const maxInvitees = features.invitees?.maxInvitees;

  const headlineFeatures = collectHeadlineFeatures(tier);

  return (
    <div className="flex flex-col gap-4 pr-10 sm:flex-row sm:items-start sm:justify-between">
      <div className="flex-1">
        <div className="flex items-baseline gap-3">
          <h3 className="font-sans text-xl font-bold text-ink">{tier.displayName}</h3>
          {isFree && (
            <span className="rounded-full bg-success/10 px-2 py-0.5 font-sans text-xs font-medium text-success">
              Free
            </span>
          )}
        </div>
        <div className="mt-3 flex flex-wrap items-center gap-4 font-sans text-sm text-ink-soft">
          <span className="inline-flex items-center gap-1.5">
            <Users className="h-3.5 w-3.5 text-ink-muted" />
            {maxPlanning === null ? 'Unlimited' : maxPlanning} planning
          </span>
          <span className="inline-flex items-center gap-1.5">
            <Mail className="h-3.5 w-3.5 text-ink-muted" />
            {maxInvitees === null ? 'Unlimited' : maxInvitees?.toLocaleString()} invitees
          </span>
        </div>
        {headlineFeatures.length > 0 && (
          <ul className="mt-3 flex flex-wrap gap-x-4 gap-y-1 font-sans text-sm text-ink-soft">
            {headlineFeatures.map((f) => (
              <li key={f} className="before:mr-2 before:text-accent before:content-['•']">
                {f}
              </li>
            ))}
          </ul>
        )}
      </div>
      <div className="text-left sm:text-right">
        <p className="font-sans text-3xl font-bold text-ink">{formatNaira(tier.amountMinor)}</p>
        <p className="font-sans text-xs text-ink-muted">per event · one-off</p>
      </div>
    </div>
  );
}

function collectHeadlineFeatures(tier: Tier): string[] {
  const f: TierFeatures = tier.featureTemplate ?? {};
  const out: string[] = [];
  if (f.ai?.copilot) out.push('AI creation copilot');
  else if (f.ai?.perSegmentSuggestions) out.push('AI per-segment ideas');
  if (f.places?.enabled) {
    const q = f.places.quota;
    out.push(q === null ? 'Unlimited vendor search' : `${q} vendor lookups`);
  }
  if (f.budget?.realTimeReconciliation) out.push('Real-time budget');
  if (f.branding?.whiteLabelSubdomain) out.push('White-label subdomain');
  else if (f.branding?.customSharePage) out.push('Branded share page');
  if (f.sharing?.publicInviteLink) out.push('Public invite link');
  if (f.marquee?.livestream) out.push('Livestream embed');
  return out.slice(0, 5);
}
