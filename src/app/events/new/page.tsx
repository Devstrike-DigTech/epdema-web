'use client';

import { useEffect, useMemo, useState } from 'react';
import { useRouter } from 'next/navigation';
import { motion } from 'framer-motion';

import { api, ApiError } from '@/lib/api-client';
import type {
  Addon,
  CreateEventDraftBody,
  CreatePaymentIntentBody,
  EventDto,
  PaymentIntentResult,
  Tier,
  TierSlug,
} from '@/lib/api-types';
import { uuidv4 } from '@/lib/uuid';

import { WizardShell } from './_components/wizard-shell';
import { StepDetails, type DetailsInput, type CopilotSuggestion } from './_components/step-details';
import { StepTier } from './_components/step-tier';
import { StepAddons } from './_components/step-addons';
import { StepReview } from './_components/step-review';

const STEPS = [
  { key: 'details', label: 'Event details' },
  { key: 'tier', label: 'Tier' },
  { key: 'addons', label: 'Add-ons' },
  { key: 'review', label: 'Review & pay' },
];

const DRAFT_STORAGE_KEY = 'epdema:wizard-draft:v1';

interface WizardDraft {
  details: DetailsInput;
  tierSlug: TierSlug | null;
  addonSlugs: string[];
  /** Phase 6·C — segments the copilot suggested. Auto-created post-commit. */
  copilotSegments: CopilotSuggestion[];
}

const EMPTY_DRAFT: WizardDraft = {
  details: {
    title: '',
    eventType: 'hangout',
    scheduledDate: null,
    description: null,
  },
  tierSlug: null,
  addonSlugs: [],
  copilotSegments: [],
};

export default function NewEventPage() {
  const router = useRouter();
  const [stepIndex, setStepIndex] = useState(0);
  const [direction, setDirection] = useState<1 | -1>(1);
  const [draft, setDraft] = useState<WizardDraft>(EMPTY_DRAFT);
  const [tiers, setTiers] = useState<Tier[] | null>(null);
  const [addons, setAddons] = useState<Addon[] | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);

  // Restore on mount
  useEffect(() => {
    if (typeof window === 'undefined') return;
    try {
      const raw = localStorage.getItem(DRAFT_STORAGE_KEY);
      if (raw) setDraft({ ...EMPTY_DRAFT, ...(JSON.parse(raw) as WizardDraft) });
    } catch {
      /* corrupted; ignore */
    }
  }, []);

  // Persist on change
  useEffect(() => {
    if (typeof window === 'undefined') return;
    localStorage.setItem(DRAFT_STORAGE_KEY, JSON.stringify(draft));
  }, [draft]);

  // Lazy-fetch catalog (also fetched inside step components, but we need it on Review)
  useEffect(() => {
    if (stepIndex < 1 || tiers !== null) return;
    void (async () => {
      const [t, a] = await Promise.all([api<Tier[]>('/tiers'), api<Addon[]>('/addons')]);
      setTiers(t);
      setAddons(a);
    })();
  }, [stepIndex, tiers]);

  const goNext = () => {
    setDirection(1);
    setStepIndex((i) => Math.min(i + 1, STEPS.length - 1));
    console.log('goNext', stepIndex + 1);
  };
  const goBack = () => {
    setDirection(-1);
    setStepIndex((i) => Math.max(i - 1, 0));
  };

  const selectedTier = useMemo(
    () => tiers?.find((t) => t.slug === draft.tierSlug) ?? null,
    [tiers, draft.tierSlug],
  );
  const selectedAddons = useMemo(
    () => addons?.filter((a) => draft.addonSlugs.includes(a.slug)) ?? [],
    [addons, draft.addonSlugs],
  );
  const totalMinor = useMemo(() => {
    const tierMinor = selectedTier ? BigInt(selectedTier.amountMinor) : 0n;
    const addonMinor = selectedAddons.reduce((sum, a) => sum + BigInt(a.amountMinor), 0n);
    return tierMinor + addonMinor;
  }, [selectedTier, selectedAddons]);

  async function handleConfirm() {
    if (!selectedTier) return;
    setSubmitting(true);
    setSubmitError(null);
    try {
      // 1. Create the event draft
      const eventBody: CreateEventDraftBody = {
        title: draft.details.title,
        eventType: draft.details.eventType,
        scheduledDate: draft.details.scheduledDate || undefined,
        description: draft.details.description || undefined,
      };
      const event = await api<EventDto>('/events', {
        method: 'POST',
        body: eventBody,
      });

      // Phase 6·C — if the copilot suggested segments and the user kept them,
      // create each one against the freshly-minted event. Best-effort: a
      // failure on one doesn't abort the wizard (the user lands in the
      // planning room and can add manually).
      if (draft.copilotSegments.length > 0) {
        for (const seg of draft.copilotSegments) {
          try {
            await api(`/events/${event.id}/segments`, {
              method: 'POST',
              body: {
                title: seg.title,
                segmentType: seg.segmentType,
                description: seg.description,
              },
            });
          } catch {
            /* swallowed; user can add manually if any failed */
          }
        }
      }

      // 2. Create the payment intent (free tier provisions immediately; paid tier returns auth URL)
      const intentBody: CreatePaymentIntentBody = {
        eventId: event.id,
        tierSlug: selectedTier.slug,
        ...(draft.addonSlugs.length > 0 && { addonSlugs: draft.addonSlugs }),
      };
      const intent = await api<PaymentIntentResult>('/payments/intents', {
        method: 'POST',
        body: intentBody,
        headers: { 'Idempotency-Key': uuidv4() },
      });

      // 3. Clear the wizard draft
      localStorage.removeItem(DRAFT_STORAGE_KEY);

      // 4. Route based on result
      if (intent.status === 'success') {
        router.push(`/events/${event.id}`);
      } else if (intent.status === 'pending' && intent.authorizationUrl) {
        // Off to Paystack — they'll redirect back to /events/[id]/return
        window.location.href = intent.authorizationUrl;
      } else {
        setSubmitError('Could not start payment. Try again.');
      }
    } catch (err) {
      setSubmitError(err instanceof ApiError ? err.message : 'Something went wrong. Try again.');
    } finally {
      setSubmitting(false);
    }
  }

  const stepTitle = [
    "What are we planning?",
    'Pick a tier',
    'Optional add-ons',
    'Review & pay',
  ][stepIndex];

  const stepSubtitle = [
    'Just the basics — you can change all of this during planning.',
    "Match the tier to the event's production value. Upgrades allowed any time before the event locks.",
    'Stack these on top of any tier. Pay once, all-in.',
    'Last check before the meter starts.',
  ][stepIndex];

  return (
    <WizardShell
      steps={STEPS}
      currentIndex={stepIndex}
      title={stepTitle}
      subtitle={stepSubtitle}
    >
      <motion.div
        key={STEPS[stepIndex].key}
        initial={{ opacity: 0, x: direction * 28 }}
        animate={{ opacity: 1, x: 0 }}
        transition={{ duration: 0.28, ease: [0.2, 0, 0, 1] }}
      >
          {stepIndex === 0 && (
            <StepDetails
              initial={draft.details}
              onNext={(values) => {
                setDraft((d) => ({ ...d, details: values }));
                goNext();
              }}
              onCopilotSegments={(segments) =>
                setDraft((d) => ({ ...d, copilotSegments: segments }))
              }
            />
          )}
          {stepIndex === 1 && (
            <StepTier
              selectedTier={draft.tierSlug}
              onSelect={(slug) => setDraft((d) => ({ ...d, tierSlug: slug }))}
              onBack={goBack}
              onNext={goNext}
            />
          )}
          {stepIndex === 2 && (
            <StepAddons
              selectedSlugs={draft.addonSlugs}
              onToggle={(slug) =>
                setDraft((d) => ({
                  ...d,
                  addonSlugs: d.addonSlugs.includes(slug)
                    ? d.addonSlugs.filter((s) => s !== slug)
                    : [...d.addonSlugs, slug],
                }))
              }
              onBack={goBack}
              onNext={goNext}
            />
          )}
          {stepIndex === 3 && selectedTier && (
            <StepReview
              details={draft.details}
              tier={selectedTier}
              addons={selectedAddons}
              totalMinor={totalMinor}
              submitting={submitting}
              submitError={submitError}
              onBack={goBack}
              onConfirm={handleConfirm}
            />
          )}
      </motion.div>
    </WizardShell>
  );
}
