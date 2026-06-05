'use client';

import { useCallback, useEffect, useState } from 'react';
import { useParams } from 'next/navigation';
import Link from 'next/link';
import { AnimatePresence, motion } from 'framer-motion';
import { ArrowLeft, ChevronDown, MessageSquareText, Send, X } from 'lucide-react';

import { api, ApiError } from '@/lib/api-client';
import { useRealtime } from '@/lib/use-realtime';
import type {
  AddInviteesResponse,
  EventDto,
  EventInviteeDto,
  InviteeCounts,
  RsvpQuestionDto,
  RsvpQuestionsResponse,
  SendInvitationsResult,
} from '@/lib/api-types';
import { formatDate } from '@/lib/format';
import { Eyebrow } from '@/components/brand';
import { Button } from '@/components/ui/button';
import { ErrorState } from '@/components/ui/error-state';
import { Skeleton } from '@/components/ui/skeleton';
import { useDialog } from '@/components/dialog-provider';
import { AddInviteeForm } from '@/components/invitees/add-invitee-form';
import { BulkAddInviteesForm } from '@/components/invitees/bulk-add-invitees-form';
import { RsvpStatusPill } from '@/components/invitees/rsvp-status-pill';
import { RemindersStrip } from '@/components/invitees/reminders-strip';
import dynamic from 'next/dynamic';

/**
 * Phase 5.7·G — these two editors are tier-gated:
 *   - RsvpQuestionsEditor → Occasion+ only
 *   - BrandEditor          → Production+ only
 * Most beta users (Free / Gathering) will never render either. Each pulls
 * in framer-motion + Radix Reorder, so dynamic-importing trims the initial
 * bundle for ~80% of users. SSR off — they're admin-only client components.
 */
const RsvpQuestionsEditor = dynamic(
  () => import('@/components/invitees/rsvp-questions-editor').then((m) => m.RsvpQuestionsEditor),
  { ssr: false },
);
const BrandEditor = dynamic(
  () => import('@/components/brand/brand-editor').then((m) => m.BrandEditor),
  { ssr: false },
);
const VibePackPanel = dynamic(
  () => import('@/components/vibe-pack/vibe-pack-panel').then((m) => m.VibePackPanel),
  { ssr: false },
);

export default function InviteesPage() {
  const params = useParams<{ id: string }>();
  const { confirm } = useDialog();

  const [event, setEvent] = useState<EventDto | null>(null);
  const [invitees, setInvitees] = useState<EventInviteeDto[] | null>(null);
  const [counts, setCounts] = useState<InviteeCounts | null>(null);
  const [questions, setQuestions] = useState<RsvpQuestionDto[]>([]);
  const [expanded, setExpanded] = useState<Set<string>>(new Set());
  const [error, setError] = useState<unknown>(null);
  const [sending, setSending] = useState(false);
  const [flash, setFlash] = useState<string | null>(null);

  const fetchAll = useCallback(async () => {
    if (!params.id) return;
    try {
      // Fetch the event first so we can check the viewer's role. The two
      // invitee endpoints are admin-gated and will 403 for non-admins — we
      // don't want that 403 to surface as a page-level error, because the
      // page has a friendly "admins only" view it should show instead.
      const e = await api<EventDto>(`/events/${params.id}`);
      setEvent(e);

      if (e.currentUserRole !== 'admin') {
        // Non-admin: stop here. The render branch below covers this.
        setInvitees([]);
        setCounts({ pending: 0, yes: 0, no: 0, maybe: 0, total: 0 });
        return;
      }

      const [list, c, q] = await Promise.all([
        api<EventInviteeDto[]>(`/events/${params.id}/invitees`),
        api<InviteeCounts>(`/events/${params.id}/invitees/counts`),
        // Questions endpoint exists for any admin event regardless of tier —
        // it just returns [] when the tier doesn't grant the feature.
        api<RsvpQuestionsResponse>(`/events/${params.id}/invitees/questions`).catch(
          () => ({ questions: [] }),
        ),
      ]);
      setInvitees(list);
      setCounts(c);
      setQuestions(q.questions);
    } catch (err) {
      setError(err);
    }
  }, [params.id]);

  useEffect(() => {
    void fetchAll();
  }, [fetchAll]);

  // The service broadcasts `event.changed` after every invitee mutation.
  useRealtime({
    eventId: params.id,
    onEventChanged: () => void fetchAll(),
  });

  const isAdmin = event?.currentUserRole === 'admin';
  const maxInvitees = (event?.features as
    | { invitees?: { maxInvitees?: number | null } }
    | undefined)?.invitees?.maxInvitees ?? null;
  const atCap =
    maxInvitees !== null && counts != null && counts.total >= maxInvitees;

  // ── Handlers ────────────────────────────────────────────────────────

  function flashFor(ms: number, msg: string) {
    setFlash(msg);
    setTimeout(() => setFlash((curr) => (curr === msg ? null : curr)), ms);
  }

  function summarizeAddResults(results: AddInviteesResponse['results']) {
    const created = results.filter((r) => r.outcome === 'created').length;
    const updated = results.filter((r) => r.outcome === 'updated').length;
    const skipped = results.filter((r) => r.outcome === 'skipped_existing').length;
    const invalid = results.filter((r) => r.outcome === 'invalid').length;
    const parts: string[] = [];
    if (created) parts.push(`${created} added`);
    if (updated) parts.push(`${updated} updated`);
    if (skipped) parts.push(`${skipped} already there`);
    if (invalid) parts.push(`${invalid} couldn't be added`);
    return parts.join(' · ') || 'No changes';
  }

  async function handleAdded(results: AddInviteesResponse['results']) {
    flashFor(3000, summarizeAddResults(results));
    void fetchAll();

    // If any rows were rejected as invalid (most often: tier cap reached),
    // surface the first reason in a dialog so it doesn't get lost.
    const firstInvalid = results.find((r) => r.outcome === 'invalid');
    if (firstInvalid) {
      await confirm({
        kind: 'warning',
        title: "Some couldn't be added",
        description:
          firstInvalid.reason ??
          'A few rows were rejected — check your tier limit or email format.',
        hideCancel: true,
        confirmLabel: 'OK',
      } as never);
    }
  }

  async function handleRemove(invitee: EventInviteeDto) {
    const ok = await confirm({
      kind: 'destructive',
      title: `Remove ${invitee.name || invitee.email}?`,
      description:
        "Their RSVP link will stop working. If they've already responded, " +
        "that response is deleted too.",
      confirmLabel: 'Remove',
    });
    if (!ok) return;
    try {
      await api(`/events/${params.id}/invitees/${invitee.id}`, { method: 'DELETE' });
      setInvitees((prev) => prev?.filter((i) => i.id !== invitee.id) ?? null);
    } catch (err) {
      await confirm({
        kind: 'error',
        title: "Couldn't remove",
        description: err instanceof ApiError ? err.message : 'Unknown error',
        hideCancel: true,
        confirmLabel: 'OK',
      } as never);
    }
  }

  async function handleSendInvitations(all: boolean) {
    setSending(true);
    try {
      const res = await api<SendInvitationsResult>(
        `/events/${params.id}/invitees/send-invitations${all ? '?all=true' : ''}`,
        { method: 'POST' },
      );
      const { attempted, succeeded, failed } = res.summary;
      if (attempted === 0) {
        flashFor(3500, 'Everyone has already been emailed — use "Resend to all" if you need to.');
      } else if (failed === 0) {
        flashFor(3500, `Sent ${succeeded} invitation${succeeded === 1 ? '' : 's'}.`);
      } else {
        await confirm({
          kind: 'warning',
          title: `Sent ${succeeded} · failed ${failed}`,
          description:
            `Resend couldn't deliver to ${failed} recipient${failed === 1 ? '' : 's'}. ` +
            'They were still marked as invited — you can share their RSVP link manually from the list below.',
          hideCancel: true,
          confirmLabel: 'OK',
        } as never);
      }
      void fetchAll();
    } catch (err) {
      await confirm({
        kind: 'error',
        title: "Couldn't send invitations",
        description: err instanceof ApiError ? err.message : 'Unknown error',
        hideCancel: true,
        confirmLabel: 'OK',
      } as never);
    } finally {
      setSending(false);
    }
  }

  async function handleCopyRsvpLink(invitee: EventInviteeDto) {
    const url = `${window.location.origin}/rsvp/${invitee.rsvpToken}`;
    try {
      await navigator.clipboard.writeText(url);
      flashFor(2200, `Copied RSVP link for ${invitee.email}`);
    } catch {
      // Fallback: show the link in a dialog so it can be copied manually.
      await confirm({
        kind: 'warning',
        title: 'Copy the link manually',
        description: url,
        hideCancel: true,
        confirmLabel: 'Done',
      } as never);
    }
  }

  // ── Render ─────────────────────────────────────────────────────────

  if (error) {
    return (
      <div className="space-y-6">
        <Link
          href={`/events/${params.id}`}
          className="link inline-flex items-center gap-1 font-sans text-sm"
        >
          <ArrowLeft className="h-4 w-4" /> Back to event
        </Link>
        <ErrorState
          error={error}
          fallback="We couldn't load the invitees for this event."
          action={
            <>
              <Button asChild variant="secondary">
                <Link href={`/events/${params.id}`}>Back to event</Link>
              </Button>
              <Button asChild variant="ghost">
                <Link href="/dashboard">Go to dashboard</Link>
              </Button>
            </>
          }
        />
      </div>
    );
  }

  if (!event || !invitees || !counts) {
    return (
      <div className="space-y-6">
        <Skeleton className="h-6 w-40" />
        <Skeleton className="h-12 w-2/3" />
        <Skeleton className="h-40" />
      </div>
    );
  }

  if (!isAdmin) {
    return (
      <div className="space-y-6">
        <Link
          href={`/events/${params.id}`}
          className="link inline-flex items-center gap-1 font-sans text-sm"
        >
          <ArrowLeft className="h-4 w-4" /> Back to event
        </Link>
        <ErrorState
          error={
            new ApiError('Forbidden', 403, {
              detail:
                'Only the event admin can manage invitees. Ask them to make you an admin if you need access.',
            })
          }
          action={
            <Button asChild variant="secondary">
              <Link href={`/events/${params.id}`}>Back to event</Link>
            </Button>
          }
        />
      </div>
    );
  }

  const uninvitedCount = invitees.filter((i) => i.invitedAt == null).length;
  const publishGate = event.state !== 'published';

  return (
    <div className="mx-auto max-w-4xl space-y-10">
      <Link
        href={`/events/${params.id}`}
        className="link inline-flex items-center gap-1 font-sans text-sm"
      >
        <ArrowLeft className="h-4 w-4" /> Back to event
      </Link>

      <header>
        <Eyebrow>Invitees · {event.title}</Eyebrow>
        <h1 className="font-sans text-4xl font-bold tracking-tight">Who's coming</h1>
        <p className="mt-3 max-w-2xl font-serif text-md text-ink-soft">
          Add the people you want at the event. They'll get an email with an RSVP link
          (yes / no / maybe) once you publish and hit <strong>Send invitations</strong>.
          Planning members — the people deciding the segments — are managed separately on the{' '}
          <Link href={`/events/${params.id}/members`} className="link">
            Members page
          </Link>
          .
        </p>
      </header>

      {/* Counts strip */}
      <section
        aria-label="RSVP counts"
        className="grid grid-cols-2 gap-3 rounded-md border border-rule bg-bg-soft p-4 sm:grid-cols-5"
      >
        <CountStat label="Total" value={counts.total} cap={maxInvitees} />
        <CountStat label="Going" value={counts.yes} accentClass="text-success-ink" />
        <CountStat label="Maybe" value={counts.maybe} accentClass="text-warning-ink" />
        <CountStat label="No" value={counts.no} accentClass="text-danger" />
        <CountStat label="Pending" value={counts.pending} accentClass="text-ink-muted" />
      </section>

      {/* Send-invitations bar */}
      <section className="rounded-md border border-accent/30 bg-accent/5 p-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="min-w-0">
            <h2 className="font-sans text-md font-bold text-ink">Send invitations</h2>
            <p className="mt-1 font-sans text-sm text-ink-soft">
              {publishGate
                ? 'Publish the event first — invitations can only go out after publish.'
                : uninvitedCount > 0
                  ? `${uninvitedCount} ${uninvitedCount === 1 ? 'invitee hasn\'t' : "invitees haven't"} been emailed yet.`
                  : "Everyone's been emailed. Use Resend to all to re-send."}
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <Button
              onClick={() => void handleSendInvitations(false)}
              loading={sending}
              disabled={publishGate || uninvitedCount === 0}
            >
              <Send className="h-4 w-4" /> Send to {uninvitedCount} uninvited
            </Button>
            <Button
              variant="secondary"
              onClick={() => void handleSendInvitations(true)}
              loading={sending}
              disabled={publishGate || invitees.length === 0}
            >
              Resend to all
            </Button>
          </div>
        </div>
      </section>

      {/* Add controls */}
      <section className="flex flex-wrap items-start gap-3">
        <AddInviteeForm eventId={params.id} onAdded={handleAdded} />
        <BulkAddInviteesForm eventId={params.id} onAdded={handleAdded} />
        {atCap && (
          <p className="font-sans text-sm text-ink-muted">
            Tier cap reached ({maxInvitees} invitees). Upgrade the tier or remove some to add
            more.
          </p>
        )}
      </section>

      {/* Custom RSVP questions (Phase 5c, Occasion+) */}
      <RsvpQuestionsEditor event={event} onSaved={() => void fetchAll()} />

      {/* Email reminders (Phase 5c, Gathering+) */}
      <RemindersStrip event={event} />

      {/* Custom branding (Phase 5c, Production+) */}
      <BrandEditor event={event} />

      {/* AI vibe pack (Phase 6·D, ai_vibe_pack add-on) */}
      <VibePackPanel event={event} onBrandApplied={() => void fetchAll()} />

      {/* Flash strip */}
      <AnimatePresence>
        {flash && (
          <motion.div
            key={flash}
            initial={{ opacity: 0, y: -4 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -4 }}
            className="rounded-md border border-success/30 bg-success/5 px-4 py-2 font-sans text-sm text-success-ink"
          >
            {flash}
          </motion.div>
        )}
      </AnimatePresence>

      {/* Invitee list */}
      {invitees.length === 0 ? (
        <div className="rounded-md border-2 border-dashed border-rule bg-bg-soft p-12 text-center">
          <p className="font-sans text-lg text-ink">No invitees yet.</p>
          <p className="mx-auto mt-2 max-w-md font-serif text-md text-ink-soft">
            Add them above — one at a time or by pasting a list.
          </p>
        </div>
      ) : (
        <section>
          <h2 className="mb-4 font-sans text-xl font-bold text-ink">
            Invitees <span className="font-normal text-ink-muted">({invitees.length})</span>
          </h2>
          <ul className="divide-y divide-rule rounded-md border border-rule bg-bg">
            <AnimatePresence initial={false}>
              {invitees.map((inv) => (
                <motion.li
                  key={inv.id}
                  layout
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0, x: 4 }}
                  className="p-4"
                >
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div className="min-w-0 flex-1">
                      <p className="font-sans text-md font-medium text-ink">
                        {inv.name || inv.email}
                      </p>
                      {inv.name && (
                        <p className="font-sans text-sm text-ink-muted">{inv.email}</p>
                      )}
                      <p className="mt-1 font-sans text-xs text-ink-muted">
                        Added {formatDate(inv.addedAt)}
                        {inv.invitedAt && ` · invited ${formatDate(inv.invitedAt)}`}
                        {inv.respondedAt && ` · replied ${formatDate(inv.respondedAt)}`}
                      </p>
                    </div>
                    <div className="flex items-center gap-2">
                      <RsvpStatusPill status={inv.status as EventInviteeDto['status']} />
                      {hasAnswers(inv, questions) && (
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() =>
                            setExpanded((prev) => {
                              const next = new Set(prev);
                              if (next.has(inv.id)) next.delete(inv.id);
                              else next.add(inv.id);
                              return next;
                            })
                          }
                          aria-expanded={expanded.has(inv.id)}
                          title="Show answers"
                        >
                          <MessageSquareText className="h-4 w-4" />
                          <ChevronDown
                            className={`h-3 w-3 transition-transform ${
                              expanded.has(inv.id) ? 'rotate-180' : ''
                            }`}
                          />
                        </Button>
                      )}
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => void handleCopyRsvpLink(inv)}
                        title="Copy the RSVP link to share manually"
                      >
                        Copy link
                      </Button>
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => void handleRemove(inv)}
                        aria-label={`Remove ${inv.name || inv.email}`}
                        title="Remove"
                      >
                        <X className="h-4 w-4" />
                      </Button>
                    </div>
                  </div>

                  <AnimatePresence initial={false}>
                    {expanded.has(inv.id) && hasAnswers(inv, questions) && (
                      <motion.dl
                        key="answers"
                        initial={{ height: 0, opacity: 0 }}
                        animate={{ height: 'auto', opacity: 1 }}
                        exit={{ height: 0, opacity: 0 }}
                        transition={{ duration: 0.2, ease: [0.2, 0, 0, 1] }}
                        className="mt-3 grid gap-2 overflow-hidden rounded-md bg-bg-soft p-3 sm:grid-cols-[180px_1fr]"
                      >
                        {questions.map((q) => {
                          const a = inv.customAnswers?.[q.id];
                          if (!a) return null;
                          return (
                            <div key={q.id} className="contents">
                              <dt className="font-sans text-xs uppercase tracking-wide text-ink-muted">
                                {q.label}
                              </dt>
                              <dd className="font-sans text-sm text-ink">{a}</dd>
                            </div>
                          );
                        })}
                      </motion.dl>
                    )}
                  </AnimatePresence>
                </motion.li>
              ))}
            </AnimatePresence>
          </ul>
        </section>
      )}
    </div>
  );
}

function hasAnswers(inv: EventInviteeDto, questions: RsvpQuestionDto[]): boolean {
  if (!inv.customAnswers || questions.length === 0) return false;
  return questions.some((q) => {
    const a = inv.customAnswers?.[q.id];
    return typeof a === 'string' && a.length > 0;
  });
}

function CountStat({
  label,
  value,
  cap,
  accentClass,
}: {
  label: string;
  value: number;
  cap?: number | null;
  accentClass?: string;
}) {
  return (
    <div className="text-center">
      <p className={`font-sans text-2xl font-bold ${accentClass ?? 'text-ink'}`}>
        {value}
        {cap != null && (
          <span className="ml-1 font-sans text-sm font-normal text-ink-muted">/ {cap}</span>
        )}
      </p>
      <p className="font-sans text-xs uppercase tracking-wide text-ink-muted">{label}</p>
    </div>
  );
}
