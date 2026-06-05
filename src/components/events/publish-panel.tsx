'use client';

import { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { motion, AnimatePresence } from 'framer-motion';
import {
  AlertTriangle,
  Calendar,
  CheckCircle2,
  Globe,
  Send,
  Sparkles,
  Users,
} from 'lucide-react';

import { api, ApiError } from '@/lib/api-client';
import { useRealtime } from '@/lib/use-realtime';
import type {
  EventDto,
  PublishBlocker,
  PublishBlockerKind,
  PublishReadiness,
} from '@/lib/api-types';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { useDialog } from '@/components/dialog-provider';
import { ShareLinkPanel } from '@/components/members/share-link-panel';
import { RenameShareSlug } from './rename-share-slug';

interface PublishPanelProps {
  event: EventDto;
  onChanged: (event: EventDto) => void;
}

const BLOCKER_ICONS: Record<PublishBlockerKind, typeof AlertTriangle> = {
  state_not_publishable: AlertTriangle,
  no_scheduled_date: Calendar,
  no_segments: Sparkles,
  unlocked_segments: Sparkles,
  odd_voting_count: Users,
};

export function PublishPanel({ event, onChanged }: PublishPanelProps) {
  const { confirm } = useDialog();
  const [readiness, setReadiness] = useState<PublishReadiness | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const isAdmin = event.currentUserRole === 'admin';
  const published = event.state === 'published' || event.state === 'past';
  const shareUrl =
    typeof window !== 'undefined' && event.shareSlug
      ? `${window.location.origin}/share/${event.shareSlug}`
      : null;

  // Only the admin needs the readiness fetch (others can't publish anyway).
  const fetchReadiness = useCallback(async () => {
    if (!isAdmin || published) return;
    try {
      const r = await api<PublishReadiness>(`/events/${event.id}/publish-readiness`);
      setReadiness(r);
    } catch {
      // Non-fatal — the publish button will simply not appear ready.
    }
  }, [event.id, isAdmin, published]);

  useEffect(() => {
    void fetchReadiness();
  }, [fetchReadiness]);

  // Refresh readiness on any room change (segment locked, member added, etc.).
  useRealtime({
    eventId: event.id,
    onSegmentChanged: () => void fetchReadiness(),
    onEventChanged: () => void fetchReadiness(),
  });

  async function handlePublish() {
    if (!readiness?.ready) return;
    const ok = await confirm({
      kind: 'confirm',
      title: 'Publish this event?',
      description:
        'The decided plan becomes shareable with a public link. Planning members can still see edits via the audit log, but the protocol stops accepting new proposals.',
      confirmLabel: 'Publish',
    });
    if (!ok) return;
    setSubmitting(true);
    try {
      const updated = await api<EventDto>(`/events/${event.id}/publish`, {
        method: 'POST',
        body: {},
      });
      onChanged(updated);
    } catch (err) {
      await confirm({
        kind: 'error',
        title: "Couldn't publish",
        description: err instanceof ApiError ? err.message : 'Unknown error',
        hideCancel: true,
        confirmLabel: 'OK',
      } as never);
    } finally {
      setSubmitting(false);
    }
  }

  // Phase 7·C — manual past-state transition. 7·D will replace this with a
  // BullMQ worker that scans `scheduledDate < now && state=published` every
  // hour, but the button stays as the manual override (also useful if the
  // worker is paused or the date drifts).
  async function handleMarkPast() {
    const ok = await confirm({
      kind: 'confirm',
      title: 'Mark this event as past?',
      description:
        'Locks the planning room and opens the review window for planning members. ' +
        "You can't undo this from the UI — only by editing the database.",
      confirmLabel: 'Mark as past',
    });
    if (!ok) return;
    setSubmitting(true);
    try {
      const updated = await api<EventDto>(`/events/${event.id}/mark-past`, {
        method: 'POST',
        body: {},
      });
      onChanged(updated);
    } catch (err) {
      await confirm({
        kind: 'error',
        title: "Couldn't mark as past",
        description: err instanceof ApiError ? err.message : 'Unknown error',
        hideCancel: true,
        confirmLabel: 'OK',
      } as never);
    } finally {
      setSubmitting(false);
    }
  }

  async function handleUnpublish() {
    const ok = await confirm({
      kind: 'warning',
      title: 'Unpublish this event?',
      description:
        "The public link will stop working. Planning room reopens for editing. " +
        'The same share URL will be reused if you publish again, so existing links bounce back to life on republish.',
      confirmLabel: 'Unpublish',
      cancelLabel: "Keep published",
    });
    if (!ok) return;
    setSubmitting(true);
    try {
      const updated = await api<EventDto>(`/events/${event.id}/unpublish`, {
        method: 'POST',
        body: {},
      });
      onChanged(updated);
    } catch (err) {
      await confirm({
        kind: 'error',
        title: "Couldn't unpublish",
        description: err instanceof ApiError ? err.message : 'Unknown error',
        hideCancel: true,
        confirmLabel: 'OK',
      } as never);
    } finally {
      setSubmitting(false);
    }
  }

  // ── Published view ──────────────────────────────────────────────────
  if (published && shareUrl) {
    return (
      <motion.section
        initial={{ opacity: 0, y: 6 }}
        animate={{ opacity: 1, y: 0 }}
        className="rounded-md border border-success/30 bg-success/5 p-6"
      >
        <div className="flex items-start gap-3">
          <CheckCircle2 className="mt-0.5 h-6 w-6 shrink-0 text-success" aria-hidden />
          <div className="min-w-0 flex-1">
            <p className="font-sans text-xs font-semibold uppercase tracking-[0.14em] text-success-ink">
              Published
            </p>
            <h3 className="mt-1 font-sans text-2xl font-bold text-ink">It's live.</h3>
            <p className="mt-2 font-serif text-md text-ink-soft">
              Anyone with this link can see the decided plan.
            </p>
          </div>
        </div>

        <ShareLinkPanel
          url={shareUrl}
          className="mt-5"
          note={
            <span className="inline-flex items-center gap-1.5 text-ink-soft">
              <Globe className="h-4 w-4 text-ink-muted" /> Public share link — no sign-in required.
            </span>
          }
        />

        {isAdmin && (
          <div className="mt-4">
            <RenameShareSlug event={event} onRenamed={onChanged} />
          </div>
        )}

        <div className="mt-5 flex flex-wrap items-center gap-3 border-t border-success/20 pt-5">
          <Button asChild variant="secondary">
            <a href={`${process.env.NEXT_PUBLIC_API_URL}/api/share/${event.shareSlug}/calendar.ics`} download>
              <Calendar className="h-4 w-4" /> Download .ics
            </a>
          </Button>
          <Button asChild variant="ghost">
            <Link href={`/share/${event.shareSlug}`} target="_blank">
              Preview public page
            </Link>
          </Button>
          {isAdmin && event.state === 'published' && (
            <Button variant="ghost" onClick={handleMarkPast} loading={submitting}>
              Mark as past
            </Button>
          )}
          {isAdmin && event.state === 'published' && (
            <Button variant="ghost" onClick={handleUnpublish} loading={submitting}>
              Unpublish
            </Button>
          )}
        </div>
      </motion.section>
    );
  }

  // ── Not admin → no panel needed yet ──────────────────────────────────
  if (!isAdmin) return null;

  // ── Admin, not yet published — show publish CTA + blockers ──────────
  return (
    <motion.section
      initial={{ opacity: 0, y: 6 }}
      animate={{ opacity: 1, y: 0 }}
      className="rounded-md border border-rule bg-bg-soft p-6"
    >
      <div className="flex items-start gap-3">
        <Send className="mt-0.5 h-5 w-5 shrink-0 text-accent" aria-hidden />
        <div className="min-w-0 flex-1">
          <h3 className="font-sans text-xl font-bold text-ink">Ready to publish?</h3>
          <p className="mt-2 font-serif text-md text-ink-soft">
            When every segment is locked and the group is even-counted, you can ship the plan.
            Publishing creates a public share link and unlocks calendar export.
          </p>
        </div>
      </div>

      {readiness === null ? (
        <Skeleton className="mt-5 h-20" />
      ) : (
        <AnimatePresence mode="wait" initial={false}>
          {readiness.ready ? (
            <motion.div
              key="ready"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="mt-5 flex flex-wrap items-center justify-between gap-3 border-t border-rule pt-5"
            >
              <p className="inline-flex items-center gap-2 font-sans text-sm text-success-ink">
                <CheckCircle2 className="h-4 w-4 text-success" /> All checks passed. {readiness.lockedSegments} of {readiness.totalSegments} segments decided.
              </p>
              <Button onClick={handlePublish} loading={submitting}>
                <Send className="h-4 w-4" /> Publish
              </Button>
            </motion.div>
          ) : (
            <motion.div
              key="blockers"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="mt-5 border-t border-rule pt-5"
            >
              <p className="font-sans text-sm font-medium text-ink-soft">
                {readiness.blockers.length === 1
                  ? "One thing to sort first:"
                  : `${readiness.blockers.length} things to sort first:`}
              </p>
              <ul className="mt-3 space-y-2">
                {readiness.blockers.map((b) => (
                  <BlockerRow key={b.kind} blocker={b} eventId={event.id} />
                ))}
              </ul>
            </motion.div>
          )}
        </AnimatePresence>
      )}
    </motion.section>
  );
}

function BlockerRow({ blocker, eventId }: { blocker: PublishBlocker; eventId: string }) {
  const Icon = BLOCKER_ICONS[blocker.kind];
  // Map each blocker to a one-click shortcut wherever it's fixable.
  const action: { href: string; label: string } | null =
    blocker.kind === 'unlocked_segments' || blocker.kind === 'no_segments'
      ? { href: `/events/${eventId}/room`, label: 'Open planning room' }
      : blocker.kind === 'odd_voting_count'
        ? { href: `/events/${eventId}/members`, label: 'Manage members' }
        : blocker.kind === 'no_scheduled_date'
          ? { href: `/events/${eventId}`, label: 'Set date (Phase 8)' }
          : null;

  return (
    <li className="flex flex-wrap items-start justify-between gap-3 rounded border border-warning/20 bg-warning/5 p-3">
      <div className="flex min-w-0 items-start gap-2">
        <Icon className="mt-0.5 h-4 w-4 shrink-0 text-warning" aria-hidden />
        <p className="font-sans text-sm text-ink">{blocker.message}</p>
      </div>
      {action && (
        <Link
          href={action.href}
          className="link shrink-0 font-sans text-sm font-medium"
        >
          {action.label} →
        </Link>
      )}
    </li>
  );
}
