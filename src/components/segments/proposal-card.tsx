'use client';

import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Flag, Lock, User, X } from 'lucide-react';

import { api, ApiError } from '@/lib/api-client';
import type { LockSegmentBody, ObjectionDto, ProposalDto } from '@/lib/api-types';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/cn';
import { useDialog } from '@/components/dialog-provider';
import { ObjectForm } from './object-form';

interface ProposalCardProps {
  proposal: ProposalDto;
  /** ID of the currently signed-in user — used to show the "Withdraw" CTA. */
  currentUserId: string;
  /** Lock context — present when the segment is mutable AND the user can lock. */
  lockContext?: {
    eventId: string;
    segmentId: string;
  };
  onProposalChanged: (proposal: ProposalDto | null) => void;
  onObjectionAdded: (proposalId: string, objection: ObjectionDto) => void;
  onObjectionWithdrawn: (proposalId: string, objectionId: string) => void;
  /** Called after a successful lock so the parent can refetch. */
  onLocked?: () => void;
}

export function ProposalCard({
  proposal,
  currentUserId,
  lockContext,
  onProposalChanged,
  onObjectionAdded,
  onObjectionWithdrawn,
  onLocked,
}: ProposalCardProps) {
  const [withdrawing, setWithdrawing] = useState(false);
  const [locking, setLocking] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const { confirm } = useDialog();

  const isMine = proposal.proposedById === currentUserId;
  // Defensive: optimistic inserts may temporarily omit `objections` before
  // the next fetchSegment resolves. Never let a missing field blank the page.
  const liveObjections = (proposal.objections ?? []).filter((o) => o.state === 'live');
  const hasObjections = liveObjections.length > 0;
  // "Lock this answer" is offered when the segment is mutable, the proposal
  // is live, and nobody currently objects to it.
  const canLock = Boolean(lockContext) && proposal.state === 'live' && !hasObjections;

  async function handleWithdraw() {
    const ok = await confirm({
      kind: 'destructive',
      title: 'Withdraw this proposal?',
      description: hasObjections
        ? `Any live objections against it (${liveObjections.length}) will also be withdrawn.`
        : "Once withdrawn, it disappears from the segment. You can always propose it again.",
      confirmLabel: 'Withdraw',
      cancelLabel: 'Keep it',
    });
    if (!ok) return;

    setError(null);
    setWithdrawing(true);
    try {
      await api(`/proposals/${proposal.id}/withdraw`, { method: 'POST' });
      onProposalChanged(null);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Could not withdraw the proposal.');
    } finally {
      setWithdrawing(false);
    }
  }

  async function handleLock() {
    if (!lockContext) return;
    const ok = await confirm({
      kind: 'confirm',
      title: 'Lock this as the decided answer?',
      description:
        "Other live proposals will be eliminated and the segment will be marked Decided. " +
        'You can unlock later if plans change — the audit log keeps a record.',
      confirmLabel: 'Lock it in',
      cancelLabel: 'Not yet',
    });
    if (!ok) return;

    setError(null);
    setLocking(true);
    try {
      const body: LockSegmentBody = { proposalId: proposal.id };
      await api(`/events/${lockContext.eventId}/segments/${lockContext.segmentId}/lock`, {
        method: 'POST',
        body,
      });
      onLocked?.();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Could not lock the segment.');
    } finally {
      setLocking(false);
    }
  }

  return (
    <motion.article
      layout
      initial={{ opacity: 0, y: 6 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -6, transition: { duration: 0.2 } }}
      transition={{ duration: 0.28, ease: [0.2, 0, 0, 1] }}
      className={cn(
        'rounded-md border bg-bg p-5',
        hasObjections ? 'border-warning/30' : 'border-rule',
      )}
    >
      {/* Header — author + state chip */}
      <header className="mb-3 flex items-baseline justify-between gap-3">
        <div className="flex items-center gap-2 font-sans text-sm text-ink-soft">
          <User className="h-3.5 w-3.5 text-ink-muted" aria-hidden />
          <span>
            {proposal.anonymous
              ? 'Anonymous'
              : proposal.proposedBy?.name || proposal.proposedBy?.email || 'Member'}
            {isMine && <span className="ml-2 font-medium text-accent-ink">(you)</span>}
          </span>
        </div>
        {hasObjections && (
          <span className="inline-flex items-center gap-1 rounded-full border border-warning/30 bg-warning/10 px-2 py-0.5 font-sans text-xs font-medium text-warning-ink">
            <Flag className="h-3 w-3" /> {liveObjections.length}{' '}
            {liveObjections.length === 1 ? 'objection' : 'objections'}
          </span>
        )}
      </header>

      {/* Body — payload */}
      <p className="font-serif text-lg text-ink">{proposal.payload.summary}</p>
      {proposal.payload.notes && (
        <p className="mt-2 font-serif text-md text-ink-soft">{proposal.payload.notes}</p>
      )}

      {/* Objections list */}
      <AnimatePresence initial={false}>
        {liveObjections.length > 0 && (
          <motion.ul
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: 'auto' }}
            exit={{ opacity: 0, height: 0 }}
            className="mt-4 space-y-2 overflow-hidden border-t border-warning/20 pt-4"
          >
            {liveObjections.map((obj) => (
              <ObjectionRow
                key={obj.id}
                objection={obj}
                isMine={obj.raisedById === currentUserId}
                onWithdrawn={() => onObjectionWithdrawn(proposal.id, obj.id)}
              />
            ))}
          </motion.ul>
        )}
      </AnimatePresence>

      {error && (
        <p className="mt-3 font-sans text-sm text-danger" role="alert">
          {error}
        </p>
      )}

      {/* Actions */}
      <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-rule pt-3">
        <ObjectForm
          proposalId={proposal.id}
          onCreated={(o) => onObjectionAdded(proposal.id, o)}
        />
        <div className="flex flex-wrap items-center gap-2">
          {canLock && (
            <Button
              variant="primary"
              size="sm"
              onClick={handleLock}
              loading={locking}
              aria-label="Lock this proposal as the decided answer"
            >
              <Lock className="h-3.5 w-3.5" /> Lock this answer
            </Button>
          )}
          {isMine && (
            <Button variant="ghost" size="sm" onClick={handleWithdraw} loading={withdrawing}>
              <X className="h-3.5 w-3.5" /> Withdraw proposal
            </Button>
          )}
        </div>
      </div>
    </motion.article>
  );
}

function ObjectionRow({
  objection,
  isMine,
  onWithdrawn,
}: {
  objection: ObjectionDto;
  isMine: boolean;
  onWithdrawn: () => void;
}) {
  const [withdrawing, setWithdrawing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleWithdraw() {
    setError(null);
    setWithdrawing(true);
    try {
      await api(`/objections/${objection.id}/withdraw`, { method: 'POST' });
      onWithdrawn();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Could not withdraw.');
    } finally {
      setWithdrawing(false);
    }
  }

  return (
    <motion.li
      layout
      initial={{ opacity: 0, x: -4 }}
      animate={{ opacity: 1, x: 0 }}
      exit={{ opacity: 0, x: 4 }}
      className="flex items-start justify-between gap-3 rounded bg-warning/5 px-3 py-2"
    >
      <div className="min-w-0">
        <p className="font-sans text-xs text-warning-ink">
          <Flag className="mr-1 inline h-3 w-3 align-text-bottom" />
          <strong>{objection.raisedBy.name || objection.raisedBy.email}</strong>{' '}
          {isMine && <span className="text-ink-muted">(you)</span>}
        </p>
        {objection.reason ? (
          <p className="mt-1 font-serif text-sm text-ink-soft">{objection.reason}</p>
        ) : (
          <p className="mt-1 font-sans text-xs italic text-ink-muted">No reason given.</p>
        )}
        {error && (
          <p className="mt-1 font-sans text-xs text-danger" role="alert">
            {error}
          </p>
        )}
      </div>
      {isMine && (
        <button
          type="button"
          onClick={handleWithdraw}
          disabled={withdrawing}
          className="shrink-0 rounded-full p-1 text-ink-muted transition-colors hover:bg-bg-soft hover:text-ink disabled:opacity-50"
          aria-label="Withdraw your objection"
          title="Withdraw your objection"
        >
          <X className="h-3.5 w-3.5" />
        </button>
      )}
    </motion.li>
  );
}
