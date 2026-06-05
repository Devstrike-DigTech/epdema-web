'use client';

import { ArrowLeft, ShieldCheck } from 'lucide-react';
import type { Tier, Addon } from '@/lib/api-types';
import { formatNaira, formatDate, titleCase } from '@/lib/format';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';

import type { DetailsInput } from './step-details';

interface StepReviewProps {
  details: DetailsInput;
  tier: Tier;
  addons: Addon[];
  totalMinor: bigint;
  submitting: boolean;
  submitError: string | null;
  onBack: () => void;
  onConfirm: () => void;
}

export function StepReview({
  details,
  tier,
  addons,
  totalMinor,
  submitting,
  submitError,
  onBack,
  onConfirm,
}: StepReviewProps) {
  const isFree = totalMinor === 0n;

  return (
    <div className="space-y-7">
      {submitError && (
        <div className="rounded border border-danger/30 bg-danger/5 px-4 py-3 font-sans text-sm text-danger">
          {submitError}
        </div>
      )}

      <Card className="p-0">
        <div className="border-b border-rule p-6">
          <p className="font-sans text-xs uppercase tracking-[0.14em] text-ink-muted">Event</p>
          <h3 className="mt-1 font-sans text-2xl font-bold text-ink">{details.title}</h3>
          <div className="mt-3 grid gap-2 sm:grid-cols-2 sm:gap-x-8">
            <KV label="Type" value={titleCase(details.eventType)} />
            <KV label="Date" value={formatDate(details.scheduledDate)} />
          </div>
          {details.description && (
            <p className="mt-4 border-t border-rule pt-4 font-serif text-md text-ink-soft">
              {details.description}
            </p>
          )}
        </div>

        <div className="border-b border-rule p-6">
          <p className="font-sans text-xs uppercase tracking-[0.14em] text-ink-muted">Tier</p>
          <div className="mt-1 flex items-baseline justify-between">
            <h4 className="font-sans text-xl font-bold text-ink">{tier.displayName}</h4>
            <span className="font-sans text-md text-ink">{formatNaira(tier.amountMinor)}</span>
          </div>
        </div>

        {addons.length > 0 && (
          <div className="border-b border-rule p-6">
            <p className="font-sans text-xs uppercase tracking-[0.14em] text-ink-muted">Add-ons</p>
            <ul className="mt-2 divide-y divide-rule">
              {addons.map((a) => (
                <li key={a.slug} className="flex items-baseline justify-between py-2 font-sans text-md">
                  <span className="text-ink">{a.displayName}</span>
                  <span className="text-ink">{formatNaira(a.amountMinor)}</span>
                </li>
              ))}
            </ul>
          </div>
        )}

        <div className="bg-bg-soft p-6">
          <div className="flex items-baseline justify-between">
            <p className="font-sans text-md font-medium text-ink-soft">Total</p>
            <p className="font-sans text-3xl font-bold text-ink">
              {formatNaira(totalMinor)}
            </p>
          </div>
          <p className="mt-1 font-sans text-xs text-ink-muted">
            VAT inclusive · paid once · refundable within 24 h if no segment is locked
          </p>
        </div>
      </Card>

      <div className="flex items-start gap-3 rounded-md border border-rule bg-bg-soft p-4 font-sans text-sm text-ink-soft">
        <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-success" aria-hidden />
        <p>
          {isFree
            ? 'Free tier — no payment, no card details. Your event is provisioned immediately.'
            : 'Paid securely via Paystack. EPDEMA never sees your card details. You’ll be redirected to complete payment.'}
        </p>
      </div>

      <div className="flex justify-between pt-2">
        <Button variant="ghost" size="lg" onClick={onBack} disabled={submitting}>
          <ArrowLeft className="h-4 w-4" /> Back
        </Button>
        <Button size="lg" onClick={onConfirm} loading={submitting}>
          {isFree ? 'Start the event' : `Pay ${formatNaira(totalMinor)} & continue`}
        </Button>
      </div>
    </div>
  );
}

function KV({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <p className="font-sans text-xs uppercase tracking-[0.14em] text-ink-muted">{label}</p>
      <p className="mt-1 font-sans text-md text-ink">{value}</p>
    </div>
  );
}
