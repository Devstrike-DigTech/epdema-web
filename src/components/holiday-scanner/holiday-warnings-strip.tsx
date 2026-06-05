'use client';

import { useCallback, useEffect, useState } from 'react';
import { AlertCircle, AlertTriangle, CalendarClock, Info } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';

import { api, ApiError } from '@/lib/api-client';
import type { EventDto } from '@/lib/api-types';
import { Button } from '@/components/ui/button';
import { useToast } from '@/components/toast-provider';

interface Warning {
  severity: 'info' | 'warning' | 'critical';
  title: string;
  detail: string;
}

interface ScanResponse {
  warnings: Warning[];
  scannedDate: string;
  costCents: number;
}

interface Props {
  event: EventDto;
}

/**
 * Phase 6·E — surfaces the holiday/conflict scan on the event detail page.
 * Three tier-aware states:
 *
 *   1. Add-on not owned          → quiet upsell card
 *   2. Owned + nothing scanned   → "Run scan" CTA
 *   3. Owned + scan up-to-date   → warnings list
 *   4. Owned + scan stale        → warnings list + "Re-run for current date"
 *
 * "Stale" is detected by comparing the cached `scannedDate` against the
 * event's current `scheduledDate`. A date change without a re-scan leaves
 * the previous warnings up so the admin can see what changed; the strip
 * banner tells them to re-roll.
 */
export function HolidayWarningsStrip({ event }: Props) {
  const { toast } = useToast();
  const f = event.features as { ai?: { holidayScanner?: boolean } };
  const owned = f?.ai?.holidayScanner === true;

  const [scan, setScan] = useState<ScanResponse | null>(null);
  const [loading, setLoading] = useState(false);
  const [scanning, setScanning] = useState(false);

  const fetchLatest = useCallback(async () => {
    if (!owned) return;
    setLoading(true);
    try {
      const res = await api<ScanResponse>(`/events/${event.id}/holiday-scan`);
      setScan(res);
    } catch {
      /* swallowed — strip just renders the "run scan" state */
    } finally {
      setLoading(false);
    }
  }, [event.id, owned]);

  useEffect(() => {
    void fetchLatest();
  }, [fetchLatest]);

  async function runScan() {
    setScanning(true);
    try {
      const res = await api<ScanResponse>(`/events/${event.id}/holiday-scan`, {
        method: 'POST',
      });
      setScan(res);
      const critical = res.warnings.filter((w) => w.severity === 'critical').length;
      if (res.warnings.length === 0) {
        toast.success('No conflicts found', `The date ${res.scannedDate} looks clear.`);
      } else if (critical > 0) {
        toast.warning(
          `${critical} critical conflict${critical > 1 ? 's' : ''} found`,
          'See the panel below for details.',
        );
      } else {
        toast.info(
          `${res.warnings.length} note${res.warnings.length > 1 ? 's' : ''} for ${res.scannedDate}`,
        );
      }
    } catch (err) {
      const msg = err instanceof ApiError ? err.message : 'Unknown error';
      if (err instanceof ApiError && err.status === 409) {
        toast.info('Already scanned', msg);
      } else if (err instanceof ApiError && err.status === 400) {
        toast.warning('Set a date first', msg);
      } else if (err instanceof ApiError && err.status === 429) {
        toast.warning('Slow down', msg);
      } else {
        toast.error("Couldn't scan", msg);
      }
    } finally {
      setScanning(false);
    }
  }

  if (!owned) {
    return (
      <section className="rounded-md border border-rule bg-bg-soft p-4">
        <h3 className="inline-flex items-center gap-2 font-sans text-md font-bold text-ink">
          <CalendarClock className="h-4 w-4 text-ink-muted" /> Holiday & conflict scan
        </h3>
        <p className="mt-1 font-sans text-sm text-ink-muted">
          A one-shot AI check on your scheduled date — flags public holidays,
          weather concerns, and competing major events. ₦900 from the add-ons
          store.
        </p>
      </section>
    );
  }

  const stale =
    scan &&
    scan.scannedDate !== '' &&
    event.scheduledDate &&
    scan.scannedDate !== event.scheduledDate;
  const hasResults = scan && scan.warnings.length > 0;

  return (
    <section className="rounded-md border border-rule bg-bg p-5">
      <header className="flex flex-wrap items-baseline justify-between gap-3">
        <div className="min-w-0">
          <h3 className="inline-flex items-center gap-2 font-sans text-md font-bold text-ink">
            <CalendarClock className="h-4 w-4 text-accent-ink" /> Holiday & conflict scan
          </h3>
          <p className="mt-1 font-sans text-sm text-ink-muted">
            {scan?.scannedDate
              ? `Scanned for ${scan.scannedDate}.`
              : "Click to scan against the event's scheduled date."}
            {stale && ' Date changed — re-run for the new one.'}
          </p>
        </div>
        {(!scan || scan.warnings.length === 0 || stale) && (
          <Button
            type="button"
            size="sm"
            onClick={runScan}
            loading={scanning}
            disabled={loading || scanning || !event.scheduledDate}
          >
            {scan?.scannedDate ? 'Re-scan' : 'Run scan'}
          </Button>
        )}
      </header>

      <AnimatePresence initial={false}>
        {hasResults && (
          <motion.ul
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: 'auto', opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: 0.24, ease: [0.2, 0, 0, 1] }}
            className="mt-4 space-y-2 overflow-hidden"
          >
            {scan!.warnings.map((w, i) => (
              <WarningRow key={i} warning={w} />
            ))}
          </motion.ul>
        )}
      </AnimatePresence>
    </section>
  );
}

function WarningRow({ warning }: { warning: Warning }) {
  const META: Record<
    Warning['severity'],
    { Icon: typeof Info; container: string; iconColor: string; label: string }
  > = {
    info: {
      Icon: Info,
      container: 'border-accent/30 bg-accent/5',
      iconColor: 'text-accent-ink',
      label: 'Info',
    },
    warning: {
      Icon: AlertTriangle,
      container: 'border-warning/30 bg-warning/10',
      iconColor: 'text-warning-ink',
      label: 'Watch',
    },
    critical: {
      Icon: AlertCircle,
      container: 'border-danger/30 bg-danger/5',
      iconColor: 'text-danger',
      label: 'Critical',
    },
  };
  const m = META[warning.severity];
  return (
    <li className={`flex items-start gap-3 rounded-md border p-3 ${m.container}`}>
      <m.Icon className={`mt-0.5 h-5 w-5 flex-shrink-0 ${m.iconColor}`} strokeWidth={2.25} />
      <div className="min-w-0">
        <p className="font-sans text-sm font-semibold text-ink">
          {warning.title}
          <span className={`ml-2 font-sans text-[10px] font-semibold uppercase tracking-wider ${m.iconColor}`}>
            {m.label}
          </span>
        </p>
        <p className="mt-1 font-sans text-sm text-ink-soft">{warning.detail}</p>
      </div>
    </li>
  );
}
