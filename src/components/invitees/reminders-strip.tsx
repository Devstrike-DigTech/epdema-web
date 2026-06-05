'use client';

import { useCallback, useEffect, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { AlarmClock, AlertTriangle, ChevronDown, CheckCircle2, X } from 'lucide-react';

import { api, ApiError } from '@/lib/api-client';
import type {
  CancelRemindersResponse,
  EventDto,
  RemindersResponse,
  ScheduledReminderDto,
} from '@/lib/api-types';
import { Button } from '@/components/ui/button';
import { useDialog } from '@/components/dialog-provider';
import { useToast } from '@/components/toast-provider';

interface Props {
  event: EventDto;
}

/**
 * Strip-style summary of scheduled email reminders.
 *
 *  - Hidden entirely for Free / Gathering tiers without the feature flag.
 *  - "0 scheduled" → quiet two-liner explaining what reminders we'll send.
 *  - "N scheduled" → fold-out list with kind + runAt + status, plus a
 *    "Cancel all" action.
 */
export function RemindersStrip({ event }: Props) {
  const features = event.features as
    | { sharing?: { emailReminders?: boolean } }
    | undefined;
  const enabled = features?.sharing?.emailReminders === true;

  const { confirm } = useDialog();
  const { toast } = useToast();
  const [open, setOpen] = useState(false);
  const [reminders, setReminders] = useState<ScheduledReminderDto[]>([]);
  const [loading, setLoading] = useState(true);
  const [cancelling, setCancelling] = useState(false);

  const fetchReminders = useCallback(async () => {
    if (!enabled) return;
    try {
      const res = await api<RemindersResponse>(
        `/events/${event.id}/invitees/reminders`,
      );
      setReminders(res.reminders);
    } catch {
      // Quietly ignore — strip just doesn't render if we can't load.
    } finally {
      setLoading(false);
    }
  }, [event.id, enabled]);

  useEffect(() => {
    void fetchReminders();
  }, [fetchReminders]);

  if (!enabled) {
    return (
      <div className="rounded-md border border-rule bg-bg-soft p-4">
        <h3 className="inline-flex items-center gap-2 font-sans text-md font-bold text-ink">
          <AlarmClock className="h-4 w-4 text-ink-muted" /> Email reminders
        </h3>
        <p className="mt-1 font-sans text-sm text-ink-muted">
          Tip: upgrade to <strong>Gathering</strong> or higher to auto-send an RSVP nudge
          (3 days after invite) and a day-before reminder.
        </p>
      </div>
    );
  }

  if (loading) return null;

  const scheduled = reminders.filter((r) => r.status === 'scheduled');
  const recent = reminders.filter((r) => r.status !== 'scheduled').slice(0, 10);

  async function handleCancelAll() {
    const ok = await confirm({
      kind: 'destructive',
      title: 'Cancel all pending reminders?',
      description:
        `${scheduled.length} email${scheduled.length === 1 ? '' : 's'} will not go out. ` +
        'You can still send invitations or re-publish the event later.',
      confirmLabel: 'Cancel reminders',
      cancelLabel: 'Keep them',
    });
    if (!ok) return;
    setCancelling(true);
    try {
      const res = await api<CancelRemindersResponse>(
        `/events/${event.id}/invitees/reminders/cancel-all`,
        { method: 'POST' },
      );
      void fetchReminders();
      toast.success(
        `${res.cancelled} reminder${res.cancelled === 1 ? '' : 's'} cancelled`,
      );
    } catch (err) {
      // Replaces the prior `confirm({kind:'error', hideCancel:true})`
      // workaround — a toast is what this surface actually wanted.
      toast.error(
        "Couldn't cancel",
        err instanceof ApiError ? err.message : 'Unknown error',
      );
    } finally {
      setCancelling(false);
    }
  }

  return (
    <section className="rounded-md border border-rule bg-bg p-5">
      <header className="flex flex-wrap items-baseline justify-between gap-3">
        <div className="min-w-0">
          <h3 className="inline-flex items-center gap-2 font-sans text-md font-bold text-ink">
            <AlarmClock className="h-4 w-4 text-accent-ink" /> Email reminders
          </h3>
          <p className="mt-1 font-sans text-sm text-ink-muted">
            {scheduled.length === 0
              ? "Nothing queued yet. We'll send an RSVP nudge 3 days after invitations go out, and a day-before reminder to anyone who said yes or maybe."
              : `${scheduled.length} email${scheduled.length === 1 ? '' : 's'} scheduled.`}
            {recent.length > 0 &&
              ` ${recent.length} recent ${recent.length === 1 ? 'entry' : 'entries'} in the log.`}
          </p>
        </div>
        {(scheduled.length > 0 || recent.length > 0) && (
          <Button
            variant={open ? 'ghost' : 'secondary'}
            size="sm"
            onClick={() => setOpen((v) => !v)}
            aria-expanded={open}
          >
            <ChevronDown
              className={`h-4 w-4 transition-transform ${open ? 'rotate-180' : ''}`}
            />
            {open ? 'Hide' : 'Show'} log
          </Button>
        )}
      </header>

      <AnimatePresence initial={false}>
        {open && (
          <motion.div
            key="log"
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: 'auto', opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: 0.24, ease: [0.2, 0, 0, 1] }}
            className="overflow-hidden"
          >
            <ul className="mt-4 divide-y divide-rule rounded-md border border-rule bg-bg-soft">
              {[...scheduled, ...recent].map((r) => (
                <li key={r.id} className="flex flex-wrap items-center justify-between gap-3 p-3">
                  <div className="min-w-0">
                    <p className="font-sans text-sm font-medium text-ink">
                      {KIND_LABELS[r.kind]}
                    </p>
                    <p className="font-sans text-xs text-ink-muted">
                      {r.status === 'scheduled'
                        ? `Runs ${formatRelative(r.runAt)}`
                        : r.sentAt
                          ? `${capitalize(r.status)} ${formatRelative(r.sentAt)}`
                          : capitalize(r.status)}
                      {r.error && <span className="ml-2 text-danger">— {r.error}</span>}
                    </p>
                  </div>
                  <StatusPill status={r.status} />
                </li>
              ))}
            </ul>

            {scheduled.length > 0 && (
              <div className="mt-4 flex justify-end">
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={handleCancelAll}
                  loading={cancelling}
                >
                  <X className="h-4 w-4" /> Cancel all pending
                </Button>
              </div>
            )}
          </motion.div>
        )}
      </AnimatePresence>
    </section>
  );
}

const KIND_LABELS: Record<string, string> = {
  rsvp_nudge: 'RSVP nudge (3 days after invite)',
  event_tomorrow: 'Day-before reminder',
};

function StatusPill({ status }: { status: ScheduledReminderDto['status'] }) {
  const META: Record<
    ScheduledReminderDto['status'],
    { label: string; icon: typeof CheckCircle2; cls: string }
  > = {
    scheduled: { label: 'Scheduled', icon: AlarmClock, cls: 'bg-bg text-ink-soft border-rule' },
    sent: { label: 'Sent', icon: CheckCircle2, cls: 'bg-success/10 text-success-ink border-success/30' },
    failed: { label: 'Failed', icon: AlertTriangle, cls: 'bg-danger/10 text-danger border-danger/30' },
    cancelled: { label: 'Cancelled', icon: X, cls: 'bg-bg text-ink-muted border-rule' },
    skipped: { label: 'Skipped', icon: X, cls: 'bg-bg text-ink-muted border-rule' },
  };
  const m = META[status];
  const Icon = m.icon;
  return (
    <span
      className={`inline-flex items-center gap-1 rounded-full border px-2 py-0.5 font-sans text-xs font-medium ${m.cls}`}
    >
      <Icon className="h-3 w-3" strokeWidth={2.25} /> {m.label}
    </span>
  );
}

function capitalize(s: string) {
  return s.charAt(0).toUpperCase() + s.slice(1);
}

/** Human-readable relative time. "in 3 days", "12 minutes ago". */
function formatRelative(iso: string): string {
  const target = new Date(iso).getTime();
  const now = Date.now();
  const diff = target - now;
  const abs = Math.abs(diff);
  const future = diff > 0;
  const rtf = new Intl.RelativeTimeFormat('en-NG', { numeric: 'auto' });
  if (abs < 60_000) return future ? 'in <1 min' : 'just now';
  if (abs < 3_600_000)
    return rtf.format(
      Math.round(diff / 60_000),
      'minute',
    );
  if (abs < 86_400_000)
    return rtf.format(
      Math.round(diff / 3_600_000),
      'hour',
    );
  return rtf.format(Math.round(diff / 86_400_000), 'day');
}
