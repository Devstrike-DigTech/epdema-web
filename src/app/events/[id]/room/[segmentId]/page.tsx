'use client';

import { useCallback, useEffect, useState } from 'react';
import { useParams } from 'next/navigation';
import Link from 'next/link';
import { motion, AnimatePresence } from 'framer-motion';
import { ArrowLeft } from 'lucide-react';

import { api, ApiError } from '@/lib/api-client';
import { useSession } from '@/lib/auth-client';
import { useRealtime } from '@/lib/use-realtime';
import type { SegmentDetailDto, ProposalDto, ObjectionDto } from '@/lib/api-types';
import { titleCase } from '@/lib/format';
import { cn } from '@/lib/cn';
import { Eyebrow } from '@/components/brand';
import { Skeleton } from '@/components/ui/skeleton';
import { segmentIcon } from '@/components/segments/segment-icons';
import { ProposalCard } from '@/components/segments/proposal-card';
import { ProposeForm } from '@/components/segments/propose-form';
import { LockedAnswer } from '@/components/segments/locked-answer';
import { LockSweep } from '@/components/motion/lock-sweep';
import { SuggestProposalsButton } from '@/components/segments/suggest-proposals';
import type { EventDto } from '@/lib/api-types';

const STATE_TONE: Record<string, { label: string; tone: string }> = {
  open:     { label: 'Open',          tone: 'bg-bg-soft text-ink-soft border-rule' },
  proposed: { label: 'Proposals in',  tone: 'bg-accent/10 text-accent-ink border-accent/30' },
  objected: { label: 'Objected',      tone: 'bg-warning/10 text-warning-ink border-warning/30' },
  locked:   { label: 'Locked',        tone: 'bg-success/10 text-success-ink border-success/30' },
};

export default function SegmentDetailPage() {
  const params = useParams<{ id: string; segmentId: string }>();
  const { data: session } = useSession();
  const [segment, setSegment] = useState<SegmentDetailDto | null>(null);
  const [event, setEvent] = useState<EventDto | null>(null);
  const [error, setError] = useState<string | null>(null);

  const fetchSegment = useCallback(async () => {
    try {
      const s = await api<SegmentDetailDto>(
        `/events/${params.id}/segments/${params.segmentId}`,
      );
      setSegment(s);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Failed to load segment');
    }
  }, [params.id, params.segmentId]);

  // Phase 6·B — the event is fetched in parallel so we can read
  // `features.ai.perSegmentSuggestions` + `currentUserRole` to decide
  // whether to mount the AI suggestion button. Failure is non-fatal —
  // the segment view still works without it.
  const fetchEvent = useCallback(async () => {
    try {
      const e = await api<EventDto>(`/events/${params.id}`);
      setEvent(e);
    } catch {
      /* swallowed — AI button stays hidden if we can't read the event */
    }
  }, [params.id]);

  useEffect(() => {
    void fetchSegment();
    void fetchEvent();
  }, [fetchSegment, fetchEvent]);

  // Realtime: refetch when this exact segment changes server-side.
  useRealtime({
    eventId: params.id,
    onSegmentChanged: (payload) => {
      if (payload.segmentId === params.segmentId) void fetchSegment();
    },
  });

  // ── Optimistic-ish state updates after each action ──────────────────

  function handleProposalCreated(p: ProposalDto) {
    setSegment((s) => (s ? { ...s, proposals: [...s.proposals, p] } : s));
    // Refresh from server to pick up the new segment state.
    void fetchSegment();
  }

  function handleProposalChanged(proposalId: string, next: ProposalDto | null) {
    setSegment((s) => {
      if (!s) return s;
      return {
        ...s,
        proposals: next == null
          ? s.proposals.filter((p) => p.id !== proposalId)
          : s.proposals.map((p) => (p.id === proposalId ? next : p)),
      };
    });
    void fetchSegment();
  }

  function handleObjectionAdded(proposalId: string, objection: ObjectionDto) {
    setSegment((s) =>
      s
        ? {
            ...s,
            proposals: s.proposals.map((p) =>
              p.id === proposalId ? { ...p, objections: [...p.objections, objection] } : p,
            ),
          }
        : s,
    );
    void fetchSegment();
  }

  function handleObjectionWithdrawn(proposalId: string, objectionId: string) {
    setSegment((s) =>
      s
        ? {
            ...s,
            proposals: s.proposals.map((p) =>
              p.id === proposalId
                ? { ...p, objections: p.objections.filter((o) => o.id !== objectionId) }
                : p,
            ),
          }
        : s,
    );
    void fetchSegment();
  }

  // ── Render ──────────────────────────────────────────────────────────

  if (error) {
    return (
      <div className="space-y-6">
        <BackLink eventId={params.id} />
        <div className="rounded border border-danger/30 bg-danger/5 px-4 py-3 font-sans text-sm text-danger">
          {error}
        </div>
      </div>
    );
  }

  if (!segment || !session) {
    return (
      <div className="space-y-8">
        <Skeleton className="h-6 w-40" />
        <Skeleton className="h-16 w-2/3" />
        <Skeleton className="h-40" />
        <Skeleton className="h-40" />
      </div>
    );
  }

  const Icon = segmentIcon(segment.segmentType);
  const tone = STATE_TONE[segment.state] ?? STATE_TONE.open;
  const liveProposals = segment.proposals.filter((p) => p.state === 'live');

  return (
    <div className="mx-auto max-w-3xl space-y-8">
      <BackLink eventId={params.id} />

      {/* Header with type icon */}
      <LockSweep locked={segment.state === 'locked'}>
        <header className="rounded-md border border-rule bg-bg p-6">
          <div className="flex items-start gap-4">
            <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-bg-soft text-accent">
              <Icon className="h-6 w-6" strokeWidth={1.5} />
            </div>
            <div className="min-w-0 flex-1">
              <Eyebrow>{titleCase(segment.segmentType)}</Eyebrow>
              <div className="flex flex-wrap items-baseline gap-3">
                <h1 className="font-sans text-3xl font-bold tracking-tight">{segment.title}</h1>
                <span
                  className={cn(
                    'inline-flex items-center rounded-full border px-2.5 py-0.5 font-sans text-xs font-medium',
                    tone.tone,
                  )}
                >
                  {tone.label}
                </span>
              </div>
              {segment.description && (
                <p className="mt-2 font-serif text-md text-ink-soft">{segment.description}</p>
              )}
            </div>
          </div>
        </header>
      </LockSweep>

      {/* Body switches based on whether the segment is locked or still being deliberated */}
      {segment.state === 'locked' ? (
        <LockedAnswer
          eventId={params.id}
          segment={segment}
          onUnlocked={() => void fetchSegment()}
        />
      ) : (
        <>
          {/* Proposals */}
          <section>
            <header className="mb-4 flex items-baseline justify-between">
              <h2 className="font-sans text-xl font-bold text-ink">
                Proposals{' '}
                <span className="font-normal text-ink-muted">
                  {liveProposals.length === 0 ? '— none yet' : `(${liveProposals.length})`}
                </span>
              </h2>
            </header>

            {liveProposals.length === 0 ? (
              <div className="rounded-md border-2 border-dashed border-rule bg-bg-soft p-8 text-center">
                <p className="font-serif text-md text-ink-soft">
                  No proposals yet. Start the deliberation.
                </p>
              </div>
            ) : (
              <motion.ul layout className="space-y-3">
                <AnimatePresence initial={false}>
                  {liveProposals.map((p) => (
                    <ProposalCard
                      key={p.id}
                      proposal={p}
                      currentUserId={session.user.id}
                      lockContext={{ eventId: params.id, segmentId: segment.id }}
                      onProposalChanged={(next) => handleProposalChanged(p.id, next)}
                      onObjectionAdded={handleObjectionAdded}
                      onObjectionWithdrawn={handleObjectionWithdrawn}
                      onLocked={() => void fetchSegment()}
                    />
                  ))}
                </AnimatePresence>
              </motion.ul>
            )}
          </section>

          {/* Propose form + AI suggestions (admin + Occasion+ only) */}
          <section className="space-y-3">
            <ProposeForm segmentId={segment.id} onCreated={handleProposalCreated} />
            {event?.currentUserRole === 'admin' &&
              (event.features as { ai?: { perSegmentSuggestions?: boolean } })?.ai
                ?.perSegmentSuggestions === true && (
                <SuggestProposalsButton
                  eventId={params.id}
                  segmentId={segment.id}
                  onProposalCreated={() => void fetchSegment()}
                />
              )}
          </section>
        </>
      )}

      {/* Phase note */}
      <aside className="rounded-md border border-rule bg-bg-soft p-4 font-sans text-sm text-ink-soft">
        <p>
          You're the only planning member right now — <strong>Phase 4</strong> introduces
          magic-link invites so others can join. Realtime updates land in <strong>Phase 3d</strong>.
        </p>
      </aside>
    </div>
  );
}

function BackLink({ eventId }: { eventId: string }) {
  return (
    <Link
      href={`/events/${eventId}/room`}
      className="link inline-flex items-center gap-1 font-sans text-sm"
    >
      <ArrowLeft className="h-4 w-4" /> Back to planning room
    </Link>
  );
}
