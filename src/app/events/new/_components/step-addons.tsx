'use client';

import { useEffect, useState } from 'react';
import { ArrowLeft, ArrowRight } from 'lucide-react';

import { api } from '@/lib/api-client';
import type { Addon } from '@/lib/api-types';
import { formatNaira } from '@/lib/format';
import { Button } from '@/components/ui/button';
import { CheckboxCard } from '@/components/ui/checkbox-card';
import { Skeleton } from '@/components/ui/skeleton';

interface StepAddonsProps {
  selectedSlugs: string[];
  onToggle: (slug: string) => void;
  onBack: () => void;
  onNext: () => void;
}

const ADDON_DESCRIPTIONS: Record<string, string> = {
  ai_vibe_pack: 'AI generates a theme, color palette, playlist seed, and dress-code suggestion.',
  holiday_scanner: 'Checks proposed dates against NG holidays, school calendars, and major fixtures.',
  vendor_shortlist: 'One-shot shortlist of 20 venues/vendors with contact details.',
  anonymous_proposals: 'Members can propose without their name attached — for sensitive decisions.',
  decision_postmortem: 'Post-event AI report on what converged fast, what dragged, what to do next time.',
  plan_again: 'Clone this event as a template once it ends — perfect for annual events.',
  highlight_reel: 'After the event, members upload pics; AI assembles a 30-second highlight reel.',
  sponsor_mode: 'Charity / community events: collect optional donations on the share page.',
  custom_email_from: 'Invites and reminders come from your branded email address.',
  planner_small: 'Vetted planner with veto on chosen segments (≤ 50 invitees).',
  planner_medium: 'Vetted planner with veto on chosen segments (≤ 250 invitees).',
  planner_large: 'Vetted planner with veto on chosen segments (250+ invitees).',
};

export function StepAddons({ selectedSlugs, onToggle, onBack, onNext }: StepAddonsProps) {
  const [addons, setAddons] = useState<Addon[] | null>(null);

  useEffect(() => {
    void (async () => {
      const a = await api<Addon[]>('/addons');
      setAddons(a);
    })();
  }, []);

  return (
    <div className="space-y-7">
      <p className="font-serif text-md text-ink-soft">
        Optional. Add on whatever's useful. You can also buy these later from the event page.
      </p>

      {addons === null ? (
        <div className="grid gap-3 sm:grid-cols-2">
          {Array.from({ length: 8 }).map((_, i) => (
            <Skeleton key={i} className="h-24" />
          ))}
        </div>
      ) : (
        <div className="grid gap-3 sm:grid-cols-2">
          {addons.map((addon) => (
            <CheckboxCard
              key={addon.slug}
              checked={selectedSlugs.includes(addon.slug)}
              onToggle={() => onToggle(addon.slug)}
            >
              <div className="flex items-baseline justify-between gap-3">
                <p className="font-sans text-md font-semibold text-ink">{addon.displayName}</p>
                <p className="shrink-0 font-sans text-sm font-bold text-ink">
                  {formatNaira(addon.amountMinor)}
                </p>
              </div>
              <p className="mt-1 font-serif text-sm text-ink-soft">
                {ADDON_DESCRIPTIONS[addon.slug] ?? ''}
              </p>
            </CheckboxCard>
          ))}
        </div>
      )}

      <div className="flex justify-between pt-2">
        <Button variant="ghost" size="lg" onClick={onBack}>
          <ArrowLeft className="h-4 w-4" /> Back
        </Button>
        <Button size="lg" onClick={onNext}>
          {selectedSlugs.length === 0 ? 'Skip add-ons' : `Continue with ${selectedSlugs.length}`}{' '}
          <ArrowRight className="h-4 w-4" />
        </Button>
      </div>
    </div>
  );
}
