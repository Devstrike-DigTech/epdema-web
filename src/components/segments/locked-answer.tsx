'use client';

import { useState } from 'react';
import { motion } from 'framer-motion';
import { CheckCircle2, Unlock } from 'lucide-react';

import { api, ApiError } from '@/lib/api-client';
import type { SegmentDetailDto, UnlockSegmentBody } from '@/lib/api-types';
import { Button } from '@/components/ui/button';
import { useDialog } from '@/components/dialog-provider';

interface LockedAnswerProps {
  eventId: string;
  segment: SegmentDetailDto;
  onUnlocked: () => void;
}

/**
 * Shown in place of the proposal list when a segment is locked.
 * Bold "Decided" treatment + the winning answer + Unlock CTA.
 */
export function LockedAnswer({ eventId, segment, onUnlocked }: LockedAnswerProps) {
  const [unlocking, setUnlocking] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const { confirm } = useDialog();

  const lockedValue = (segment.lockedValue ?? {}) as {
    summary?: string;
    notes?: string;
  };

  async function handleUnlock() {
    const ok = await confirm({
      kind: 'warning',
      title: 'Unlock this segment?',
      description:
        'All proposals will go back to live — including the eliminated ones. ' +
        'The decision will be auditable but the segment becomes editable again.',
      confirmLabel: 'Unlock',
      cancelLabel: "Keep it locked",
    });
    if (!ok) return;

    setError(null);
    setUnlocking(true);
    try {
      const body: UnlockSegmentBody = {}; // reason capture comes in Phase 8 polish
      await api(`/events/${eventId}/segments/${segment.id}/unlock`, {
        method: 'POST',
        body,
      });
      onUnlocked();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Could not unlock the segment.');
    } finally {
      setUnlocking(false);
    }
  }

  return (
    <motion.div
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.32, ease: [0.2, 0, 0, 1] }}
      className="rounded-md border border-success/30 bg-success/5 p-6"
    >
      <div className="flex items-start gap-3">
        <CheckCircle2 className="mt-0.5 h-6 w-6 shrink-0 text-success" aria-hidden />
        <div className="min-w-0 flex-1">
          <p className="font-sans text-xs font-semibold uppercase tracking-[0.14em] text-success-ink">
            Decided
          </p>
          <h3 className="mt-1 font-serif text-2xl text-ink">
            {lockedValue.summary ?? '(no summary)'}
          </h3>
          {lockedValue.notes && (
            <p className="mt-2 font-serif text-md text-ink-soft">{lockedValue.notes}</p>
          )}
          {segment.lockedAt && (
            <p className="mt-3 font-sans text-xs text-ink-muted">
              Locked{' '}
              {new Intl.DateTimeFormat('en-NG', {
                dateStyle: 'medium',
                timeStyle: 'short',
              }).format(new Date(segment.lockedAt))}
            </p>
          )}
        </div>
      </div>

      {error && (
        <p className="mt-3 font-sans text-sm text-danger" role="alert">
          {error}
        </p>
      )}

      <div className="mt-5 flex items-center gap-3 border-t border-success/20 pt-4">
        <Button variant="ghost" size="sm" onClick={handleUnlock} loading={unlocking}>
          <Unlock className="h-3.5 w-3.5" /> Unlock
        </Button>
        <p className="font-sans text-xs text-ink-muted">
          Unlocking re-opens the segment so it can be re-deliberated.
        </p>
      </div>
    </motion.div>
  );
}
