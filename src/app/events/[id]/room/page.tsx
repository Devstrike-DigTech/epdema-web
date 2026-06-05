'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { useParams, useRouter } from 'next/navigation';
import Link from 'next/link';
import { AnimatePresence, motion, Reorder } from 'framer-motion';
import { ArrowLeft, ArrowRight, CheckCircle2, Plus, GripVertical } from 'lucide-react';

import { api, ApiError } from '@/lib/api-client';
import { useRealtime } from '@/lib/use-realtime';
import type {
  EventDto,
  ReorderSegmentsBody,
  SegmentDto,
} from '@/lib/api-types';
import { titleCase } from '@/lib/format';
import { Eyebrow } from '@/components/brand';
import { Skeleton } from '@/components/ui/skeleton';
import { Button } from '@/components/ui/button';
import { useDialog } from '@/components/dialog-provider';
import { SegmentCard } from '@/components/segments/segment-card';
import dynamic from 'next/dynamic';

/**
 * Phase 5.7·G — SegmentForm only mounts when an admin opens the
 * create/edit flyout. Lazy-loading it pulls the react-hook-form +
 * zod-resolver subtree out of the initial bundle for the (more common)
 * read-only viewer path.
 */
const SegmentForm = dynamic(
  () => import('@/components/segments/segment-form').then((m) => m.SegmentForm),
  { ssr: false },
);

export default function PlanningRoomPage() {
  const params = useParams<{ id: string }>();
  const router = useRouter();
  const { confirm } = useDialog();

  const [event, setEvent] = useState<EventDto | null>(null);
  const [segments, setSegments] = useState<SegmentDto[] | null>(null);
  const [error, setError] = useState<string | null>(null);

  const [creating, setCreating] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [reordering, setReordering] = useState(false);

  // Suppress realtime-triggered refetches while a reorder save is in flight,
  // so the server's eventual broadcast doesn't snap us back to the pre-save
  // order before our optimistic state settles.
  const pendingReorderRef = useRef(false);

  const fetchAll = useCallback(async () => {
    if (!params.id) return;
    if (pendingReorderRef.current) return;
    try {
      const [e, s] = await Promise.all([
        api<EventDto>(`/events/${params.id}`),
        api<SegmentDto[]>(`/events/${params.id}/segments`),
      ]);
      setEvent(e);
      setSegments(s);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Failed to load planning room');
    }
  }, [params.id]);

  useEffect(() => {
    void fetchAll();
  }, [fetchAll]);

  useRealtime({
    eventId: params.id,
    onSegmentChanged: () => void fetchAll(),
    onEventChanged: () => void fetchAll(),
  });

  const isAdmin = event?.currentUserRole === 'admin';
  const maxSegments = (event?.features as { event?: { maxSegments?: number | null } } | undefined)
    ?.event?.maxSegments ?? null;
  const atCap = maxSegments !== null && segments != null && segments.length >= maxSegments;

  // ── Admin handlers ──────────────────────────────────────────────────

  async function handleDelete(segment: SegmentDto) {
    const ok = await confirm({
      kind: 'destructive',
      title: `Delete "${segment.title}"?`,
      description:
        'The segment and all its history go away. This cannot be undone. ' +
        "Locked segments can't be deleted — unlock them first.",
      confirmLabel: 'Delete segment',
    });
    if (!ok) return;
    try {
      await api(`/events/${params.id}/segments/${segment.id}`, { method: 'DELETE' });
      // Optimistic remove; realtime will reconcile.
      setSegments((prev) => prev?.filter((s) => s.id !== segment.id) ?? null);
    } catch (err) {
      await confirm({
        kind: 'error',
        title: "Couldn't delete",
        description: err instanceof ApiError ? err.message : 'Unknown error',
        hideCancel: true,
        confirmLabel: 'OK',
      } as never);
    }
  }

  async function handleReorder(newOrder: SegmentDto[]) {
    if (!segments) return;
    // Optimistic local update so the drag feels instant.
    setSegments(newOrder.map((s, i) => ({ ...s, position: i })));
    setReordering(true);
    pendingReorderRef.current = true;
    try {
      const body: ReorderSegmentsBody = { orderedIds: newOrder.map((s) => s.id) };
      const fresh = await api<SegmentDto[]>(`/events/${params.id}/segments/reorder`, {
        method: 'POST',
        body,
      });
      setSegments(fresh);
    } catch (err) {
      await confirm({
        kind: 'error',
        title: "Couldn't save the new order",
        description: err instanceof ApiError ? err.message : 'Unknown error',
        hideCancel: true,
        confirmLabel: 'OK',
      } as never);
      // Revert by refetching.
      void fetchAll();
    } finally {
      setReordering(false);
      pendingReorderRef.current = false;
    }
  }

  // ── Render ──────────────────────────────────────────────────────────

  if (error) {
    return (
      <div className="space-y-6">
        <Link href={`/events/${params.id}`} className="link inline-flex items-center gap-1 font-sans text-sm">
          <ArrowLeft className="h-4 w-4" /> Back to event
        </Link>
        <div className="rounded border border-danger/30 bg-danger/5 px-4 py-3 font-sans text-sm text-danger">
          {error}
        </div>
      </div>
    );
  }

  if (!event || !segments) {
    return (
      <div className="space-y-8">
        <Skeleton className="h-8 w-40" />
        <Skeleton className="h-12 w-2/3" />
        <div className="space-y-3">
          {Array.from({ length: 4 }).map((_, i) => (
            <Skeleton key={i} className="h-24" />
          ))}
        </div>
      </div>
    );
  }

  const lockedCount = segments.filter((s) => s.state === 'locked').length;
  const progress = segments.length === 0 ? 0 : Math.round((lockedCount / segments.length) * 100);

  return (
    <div className="space-y-10">
      <Link href={`/events/${params.id}`} className="link inline-flex items-center gap-1 font-sans text-sm">
        <ArrowLeft className="h-4 w-4" /> Back to event
      </Link>

      <header>
        <Eyebrow>Planning room · {titleCase(event.eventType)}</Eyebrow>
        <h1 className="font-sans text-4xl font-bold tracking-tight">{event.title}</h1>
        <p className="mt-3 max-w-2xl font-serif text-md text-ink-soft">
          Each card below is one decision your group will make together. Open it, propose
          alternatives, raise objections, and lock it once one suggestion survives.
          {isAdmin && (
            <>
              {' '}As admin, you can also add new segments, rename them, reorder them by dragging the handle,
              or delete unused ones.
            </>
          )}
        </p>

        <ProgressBar locked={lockedCount} total={segments.length} percent={progress} />
      </header>

      {/* Show "ready to publish" pointer back to the event page when every
          segment is locked and the event isn't already published. */}
      <AnimatePresence initial={false}>
        {segments.length > 0 &&
          lockedCount === segments.length &&
          event.state !== 'published' &&
          event.state !== 'past' && (
            <motion.aside
              key="ready-banner"
              initial={{ opacity: 0, y: -8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -8 }}
              transition={{ duration: 0.28, ease: [0.2, 0, 0, 1] }}
              className="rounded-md border border-success/30 bg-success/5 p-5"
            >
              <div className="flex flex-wrap items-center justify-between gap-3">
                <p className="inline-flex items-center gap-2 font-sans text-md text-success-ink">
                  <CheckCircle2 className="h-5 w-5 text-success" />
                  Every segment is decided.{' '}
                  {isAdmin ? 'Ready to publish.' : 'The admin can publish now.'}
                </p>
                <Link
                  href={`/events/${params.id}`}
                  className="link inline-flex items-center gap-1 font-sans text-sm font-medium"
                >
                  {isAdmin ? 'Go publish' : 'View event'} <ArrowRight className="h-3.5 w-3.5" />
                </Link>
              </div>
            </motion.aside>
          )}
      </AnimatePresence>

      {/* Admin: Add-segment CTA / inline form */}
      {isAdmin && (
        <section>
          {creating ? (
            <SegmentForm
              mode="create"
              eventId={params.id}
              onCreated={(seg) => {
                // Close first so the form definitely unmounts even if the
                // optimistic update below somehow throws. The realtime
                // event.changed broadcast from the server will repopulate
                // segments within ~200ms either way, but we also add it
                // optimistically so the new card shows immediately.
                setCreating(false);
                setSegments((prev) => {
                  if (!prev) return [seg];
                  if (prev.some((s) => s.id === seg.id)) return prev; // realtime beat us
                  return [...prev, seg];
                });
              }}
              onCancel={() => setCreating(false)}
            />
          ) : (
            <div className="flex items-center justify-between gap-3">
              <Button onClick={() => setCreating(true)} disabled={atCap}>
                <Plus className="h-4 w-4" /> Add a segment
              </Button>
              {atCap && (
                <p className="font-sans text-sm text-ink-muted">
                  Tier limit reached ({maxSegments} segments). Upgrade the tier or delete one to add more.
                </p>
              )}
              {!atCap && reordering && (
                <p className="font-sans text-sm text-ink-muted">Saving new order…</p>
              )}
            </div>
          )}
        </section>
      )}

      {segments.length === 0 ? (
        <div className="rounded-md border-2 border-dashed border-rule bg-bg-soft p-12 text-center">
          <p className="font-sans text-lg text-ink">No segments yet.</p>
          <p className="mx-auto mt-2 max-w-md font-serif text-md text-ink-soft">
            {isAdmin
              ? 'Add your first one above. Defaults are auto-created on provisioning — if this is empty, the event may need to be re-provisioned.'
              : 'The admin hasn\'t added any segments yet.'}
          </p>
        </div>
      ) : isAdmin ? (
        // Admin path: reorderable list (drag-and-drop via Framer Motion's <Reorder>).
        <Reorder.Group
          axis="y"
          values={segments}
          onReorder={handleReorder}
          className="space-y-3"
        >
          {segments.map((segment) => (
            <Reorder.Item
              key={segment.id}
              value={segment}
              dragListener={editingId === null}
              // Slight scale on drag for tactile feedback.
              whileDrag={{ scale: 1.01, boxShadow: '0 8px 28px rgba(26, 26, 26, 0.10)' }}
            >
              {editingId === segment.id ? (
                <SegmentForm
                  mode="edit"
                  eventId={params.id}
                  segment={segment}
                  onUpdated={(updated) => {
                    setEditingId(null);
                    setSegments((prev) =>
                      prev?.map((s) => (s.id === updated.id ? updated : s)) ?? null,
                    );
                  }}
                  onCancel={() => setEditingId(null)}
                />
              ) : (
                <SegmentCard
                  segment={segment}
                  onClick={() => router.push(`/events/${params.id}/room/${segment.id}`)}
                  adminMode
                  showDragHandle
                  onEdit={() => setEditingId(segment.id)}
                  onDelete={() => void handleDelete(segment)}
                  suppressMountAnimation
                />
              )}
            </Reorder.Item>
          ))}
        </Reorder.Group>
      ) : (
        // Non-admin path: static list, no drag.
        <section className="space-y-3">
          {segments.map((segment) => (
            <SegmentCard
              key={segment.id}
              segment={segment}
              onClick={() => router.push(`/events/${params.id}/room/${segment.id}`)}
            />
          ))}
        </section>
      )}
    </div>
  );
}

function ProgressBar({ locked, total, percent }: { locked: number; total: number; percent: number }) {
  return (
    <div className="mt-8 max-w-md">
      <div className="flex items-baseline justify-between font-sans text-sm text-ink-soft">
        <span>
          <span className="font-bold text-ink">{locked}</span> of {total} decided
        </span>
        <span className="text-ink-muted">{percent}%</span>
      </div>
      <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-rule">
        <div
          className="h-full rounded-full bg-accent transition-all duration-slow ease-standard"
          style={{ width: `${percent}%` }}
          role="progressbar"
          aria-valuenow={percent}
          aria-valuemin={0}
          aria-valuemax={100}
        />
      </div>
    </div>
  );
}
