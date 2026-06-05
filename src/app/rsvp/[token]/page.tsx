'use client';

import { useEffect, useState } from 'react';
import { useParams } from 'next/navigation';
import Link from 'next/link';
import { AnimatePresence, motion } from 'framer-motion';
import {
  ArrowRight,
  Calendar,
  Check,
  CheckCircle2,
  CircleHelp,
  Download,
  Mail,
  X,
  XCircle,
} from 'lucide-react';

import { api, ApiError } from '@/lib/api-client';
import type { PublicRsvpDto, RsvpStatus, SubmitRsvpBody } from '@/lib/api-types';
import { formatDate, titleCase } from '@/lib/format';
import { Brand, Eyebrow } from '@/components/brand';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Skeleton } from '@/components/ui/skeleton';
import { BrandedShell } from '@/components/brand/branded-shell';

type Choice = Exclude<RsvpStatus, 'pending'>;

const CHOICES: { value: Choice; label: string; icon: typeof Check; cls: string; ringCls: string }[] = [
  {
    value: 'yes',
    label: "I'm in",
    icon: Check,
    cls: 'border-success/40 bg-success/5 hover:bg-success/10 text-success-ink',
    ringCls: 'ring-success/60 border-success bg-success/10',
  },
  {
    value: 'maybe',
    label: 'Maybe',
    icon: CircleHelp,
    cls: 'border-warning/40 bg-warning/5 hover:bg-warning/10 text-warning-ink',
    ringCls: 'ring-warning/60 border-warning bg-warning/10',
  },
  {
    value: 'no',
    label: "Can't make it",
    icon: X,
    cls: 'border-danger/40 bg-danger/5 hover:bg-danger/10 text-danger',
    ringCls: 'ring-danger/60 border-danger bg-danger/10',
  },
];

/**
 * Public RSVP page. NO auth — possession of the token in the URL is enough.
 * Submitting is idempotent: the invitee can change their mind any time.
 */
export default function RsvpPage() {
  const params = useParams<{ token: string }>();
  const [data, setData] = useState<PublicRsvpDto | null>(null);
  const [error, setError] = useState<string | null>(null);

  const [name, setName] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [justSubmitted, setJustSubmitted] = useState(false);
  const [pendingChoice, setPendingChoice] = useState<Choice | null>(null);

  // Phase 5c: which status the user is preparing to submit (yes/maybe with
  // questions) but hasn't confirmed yet. When this is set, the question form
  // is visible below the tiles.
  const [draftStatus, setDraftStatus] = useState<Choice | null>(null);
  const [answers, setAnswers] = useState<Record<string, string>>({});

  useEffect(() => {
    if (!params.token) return;
    void (async () => {
      try {
        const d = await api<PublicRsvpDto>(`/rsvp/${params.token}`);
        setData(d);
        if (d.invitee.name) setName(d.invitee.name);
        if (d.invitee.customAnswers) setAnswers(d.invitee.customAnswers);
      } catch (err) {
        setError(err instanceof ApiError ? err.message : 'Could not load this invitation.');
      }
    })();
  }, [params.token]);

  /** Submit RSVP to the backend. `answersOverride` lets handleTileClick clear
   *  answers for a "no" submission without waiting for state. */
  async function submit(choice: Choice, answersOverride?: Record<string, string>) {
    if (!data) return;
    setPendingChoice(choice);
    setSubmitting(true);
    setError(null);
    try {
      const body: SubmitRsvpBody = {
        status: choice,
        name: name.trim() || undefined,
        customAnswers: answersOverride ?? answers,
      };
      const updated = await api<PublicRsvpDto>(`/rsvp/${params.token}`, {
        method: 'POST',
        body,
      });
      setData(updated);
      setJustSubmitted(true);
      setDraftStatus(null);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Could not save your reply.');
    } finally {
      setSubmitting(false);
      setPendingChoice(null);
    }
  }

  /** Tile click handler. Routes to the right flow based on question count. */
  function handleTileClick(choice: Choice) {
    if (!data) return;
    setJustSubmitted(false);
    const hasQuestions = data.event.rsvpQuestions.length > 0;
    // "no" never needs answers — submit immediately and clear any prior ones.
    if (choice === 'no') {
      setAnswers({});
      void submit('no', {});
      return;
    }
    if (!hasQuestions) {
      void submit(choice);
      return;
    }
    // yes / maybe with questions → reveal the form first.
    setDraftStatus(choice);
  }

  if (error) {
    return (
      <PageShell>
        <div className="rounded-md border border-rule bg-bg p-12 text-center">
          <XCircle className="mx-auto h-12 w-12 text-danger" />
          <h1 className="mt-4 font-sans text-2xl font-bold tracking-tight">
            Invitation unavailable
          </h1>
          <p className="mt-2 font-serif text-md text-ink-soft">{error}</p>
          <p className="mt-6 font-sans text-sm text-ink-muted">
            If you think this is a mistake, ask the organizer to re-send your link.
          </p>
        </div>
      </PageShell>
    );
  }

  if (!data) {
    return (
      <PageShell>
        <Skeleton className="h-8 w-40" />
        <Skeleton className="mt-4 h-14 w-2/3" />
        <Skeleton className="mt-10 h-40" />
      </PageShell>
    );
  }

  const { invitee, event } = data;
  const currentStatus = invitee.status as RsvpStatus;
  const apiUrl = process.env.NEXT_PUBLIC_API_URL ?? 'http://localhost:3001';
  const icsUrl = event.shareSlug
    ? `${apiUrl}/api/share/${event.shareSlug}/calendar.ics`
    : null;
  const shareUrl = event.shareSlug ? `/share/${event.shareSlug}` : null;

  return (
    <PageShell brand={event.brand} title={event.title}>
      <motion.header
        initial={{ opacity: 0, y: 8 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.32, ease: [0.2, 0, 0, 1] }}
      >
        <Eyebrow>{titleCase(event.eventType)} · You're invited</Eyebrow>
        <h1 className="font-sans text-5xl font-bold leading-[1.05] tracking-tight text-ink sm:text-6xl">
          {event.title}
        </h1>

        <div className="mt-6 flex flex-wrap items-center gap-x-6 gap-y-2 font-sans text-md text-ink-soft">
          <span className="inline-flex items-center gap-2">
            <Calendar className="h-4 w-4 text-ink-muted" />{' '}
            {event.scheduledDate ? formatDate(event.scheduledDate) : 'Date TBA'}
          </span>
          <span className="inline-flex items-center gap-2 text-ink-muted">
            <Mail className="h-4 w-4" /> Invited as {invitee.email}
          </span>
        </div>

        {event.description && (
          <p className="mt-6 max-w-2xl font-serif text-lg leading-relaxed text-ink-soft">
            {event.description}
          </p>
        )}
      </motion.header>

      <motion.section
        initial={{ opacity: 0, y: 8 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.32, ease: [0.2, 0, 0, 1], delay: 0.08 }}
        className="mt-12 rounded-md border border-rule bg-bg p-6 sm:p-8"
      >
        <h2 className="font-sans text-2xl font-bold tracking-tight text-ink">
          {currentStatus === 'pending' ? 'Will you make it?' : "You've already replied"}
        </h2>
        <p className="mt-2 font-serif text-md text-ink-soft">
          {currentStatus === 'pending'
            ? 'Pick one. You can change your mind any time before the event.'
            : 'You can change your reply below. The organizer will see the update right away.'}
        </p>

        <div className="mt-6">
          <Label htmlFor="rsvp-name">Your name (optional)</Label>
          <Input
            id="rsvp-name"
            type="text"
            placeholder="So the organizer knows it's you"
            value={name}
            onChange={(e) => setName(e.target.value)}
            maxLength={120}
          />
        </div>

        <div className="mt-6 grid gap-3 sm:grid-cols-3">
          {CHOICES.map((c) => {
            const isCurrent = currentStatus === c.value;
            const isPending = pendingChoice === c.value;
            const Icon = c.icon;
            return (
              <button
                key={c.value}
                type="button"
                onClick={() => handleTileClick(c.value)}
                disabled={submitting}
                aria-pressed={isCurrent || draftStatus === c.value}
                className={`group relative flex flex-col items-center gap-2 rounded-md border-2 px-4 py-6 font-sans text-md font-medium transition-all duration-base ease-standard focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-60 ${
                  isCurrent || draftStatus === c.value ? `${c.ringCls} ring-2` : c.cls
                }`}
              >
                {isPending && (
                  <span
                    aria-hidden
                    className="absolute right-3 top-3 h-4 w-4 animate-spin rounded-full border-2 border-current border-r-transparent"
                  />
                )}
                <Icon className="h-7 w-7" strokeWidth={2.25} aria-hidden />
                {c.label}
                {isCurrent && draftStatus === null && (
                  <span className="font-sans text-xs font-normal text-ink-muted">
                    Your current reply
                  </span>
                )}
                {draftStatus === c.value && !isCurrent && (
                  <span className="font-sans text-xs font-normal text-ink-muted">
                    Fill the form below
                  </span>
                )}
              </button>
            );
          })}
        </div>

        <AnimatePresence>
          {draftStatus && event.rsvpQuestions.length > 0 && (
            <motion.form
              key="qform"
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: 'auto' }}
              exit={{ opacity: 0, height: 0 }}
              transition={{ duration: 0.28, ease: [0.2, 0, 0, 1] }}
              onSubmit={(e) => {
                e.preventDefault();
                void submit(draftStatus);
              }}
              className="mt-6 overflow-hidden"
            >
              <div className="space-y-5 rounded-md border border-rule bg-bg-soft p-5 sm:p-6">
                <p className="font-sans text-sm text-ink-soft">
                  A few questions from the organizer
                  {event.rsvpQuestions.some((q) => q.required) && (
                    <span className="text-ink-muted">
                      {' '}
                      — required ones are marked <span className="text-danger">*</span>
                    </span>
                  )}
                  .
                </p>

                {event.rsvpQuestions.map((q) => (
                  <div key={q.id}>
                    <Label htmlFor={`a-${q.id}`}>
                      {q.label}
                      {q.required && <span className="ml-1 text-danger">*</span>}
                    </Label>
                    {q.type === 'text' ? (
                      <Input
                        id={`a-${q.id}`}
                        value={answers[q.id] ?? ''}
                        onChange={(e) =>
                          setAnswers((prev) => ({ ...prev, [q.id]: e.target.value }))
                        }
                        maxLength={500}
                      />
                    ) : (
                      <div className="mt-2 flex flex-wrap gap-2">
                        {(q.options ?? []).map((opt) => {
                          const selected = answers[q.id] === opt;
                          return (
                            <button
                              key={opt}
                              type="button"
                              onClick={() =>
                                setAnswers((prev) => ({
                                  ...prev,
                                  [q.id]: selected ? '' : opt,
                                }))
                              }
                              aria-pressed={selected}
                              className={`rounded-full border px-3 py-1 font-sans text-sm transition-colors ${
                                selected
                                  ? 'border-accent bg-accent/15 text-ink'
                                  : 'border-rule bg-bg text-ink-soft hover:bg-bg-raised'
                              }`}
                            >
                              {opt}
                            </button>
                          );
                        })}
                      </div>
                    )}
                  </div>
                ))}

                <div className="flex flex-wrap items-center justify-end gap-2 border-t border-rule pt-4">
                  <Button
                    type="button"
                    variant="ghost"
                    onClick={() => setDraftStatus(null)}
                    disabled={submitting}
                  >
                    Cancel
                  </Button>
                  <Button type="submit" loading={submitting}>
                    Save reply
                  </Button>
                </div>
              </div>
            </motion.form>
          )}
        </AnimatePresence>

        <AnimatePresence>
          {justSubmitted && draftStatus === null && (
            <motion.p
              key="confirm"
              initial={{ opacity: 0, y: 4 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.24 }}
              className="mt-5 inline-flex items-center gap-2 rounded-md bg-success/10 px-3 py-2 font-sans text-sm text-success-ink"
            >
              <CheckCircle2 className="h-4 w-4 text-success" />
              Reply saved. {currentStatus === 'yes'
                ? "We'll let the organizer know you're in."
                : currentStatus === 'maybe'
                  ? "We'll keep your seat warm."
                  : 'Thanks for letting us know.'}
            </motion.p>
          )}
        </AnimatePresence>
      </motion.section>

      {/* After-RSVP affordances — calendar download + plan view (if published & shareable). */}
      {(currentStatus === 'yes' || currentStatus === 'maybe') && (icsUrl || shareUrl) && (
        <motion.section
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.32, ease: [0.2, 0, 0, 1], delay: 0.16 }}
          className="mt-8 flex flex-wrap gap-3"
        >
          {icsUrl && (
            <Button asChild>
              <a href={icsUrl} download>
                <Download className="h-4 w-4" /> Add to calendar
              </a>
            </Button>
          )}
          {shareUrl && (
            <Button asChild variant="secondary">
              <Link href={shareUrl}>
                See the plan <ArrowRight className="h-4 w-4" />
              </Link>
            </Button>
          )}
        </motion.section>
      )}

      <p className="mt-12 font-sans text-sm text-ink-muted">
        Got this by mistake? Just close the page — the organizer will see no reply and follow up
        if needed.
      </p>
    </PageShell>
  );
}

function PageShell({
  children,
  brand,
  title,
}: {
  children: React.ReactNode;
  brand?: PublicRsvpDto['event']['brand'];
  title?: string;
}) {
  return (
    <div className="min-h-screen bg-bg">
      <header className="border-b border-rule">
        <div className="container-page flex h-16 items-center">
          <Brand />
        </div>
      </header>
      <BrandedShell brand={brand ?? null} title={title}>
        <main className="container-narrow py-16 sm:py-24">{children}</main>
      </BrandedShell>
    </div>
  );
}
