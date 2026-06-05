'use client';

import { useEffect, useState } from 'react';
import { useParams } from 'next/navigation';
import { motion } from 'framer-motion';
import { Calendar, CheckCircle2, Download, XCircle } from 'lucide-react';

import { api, ApiError } from '@/lib/api-client';
import type { PublicDecisionDto, PublicShareDto } from '@/lib/api-types';
import { formatDate, titleCase } from '@/lib/format';
import { Brand, Eyebrow } from '@/components/brand';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { segmentIcon } from '@/components/segments/segment-icons';
import { BrandedShell } from '@/components/brand/branded-shell';
import { RatingBadge } from '@/components/reviews/rating-badge';

/**
 * Public share page. NO auth — anyone with the slug can view.
 * Designed to be print-friendly: the decided plan should look good on
 * a phone, a desktop, or a printed sheet for the day-of.
 */
export default function SharePage() {
  const params = useParams<{ slug: string }>();
  const [event, setEvent] = useState<PublicShareDto | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!params.slug) return;
    void (async () => {
      try {
        const e = await api<PublicShareDto>(`/share/${params.slug}`);
        setEvent(e);
      } catch (err) {
        setError(err instanceof ApiError ? err.message : 'Failed to load the plan.');
      }
    })();
  }, [params.slug]);

  if (error) {
    return (
      <PageShell>
        <div className="rounded-md border border-rule bg-bg p-12 text-center">
          <XCircle className="mx-auto h-12 w-12 text-danger" />
          <h1 className="mt-4 font-sans text-2xl font-bold tracking-tight">Plan unavailable</h1>
          <p className="mt-2 font-serif text-md text-ink-soft">{error}</p>
        </div>
      </PageShell>
    );
  }

  if (!event) {
    return (
      <PageShell>
        <Skeleton className="h-8 w-40" />
        <Skeleton className="mt-4 h-12 w-2/3" />
        <Skeleton className="mt-8 h-32" />
        <Skeleton className="mt-4 h-32" />
      </PageShell>
    );
  }

  const apiUrl = process.env.NEXT_PUBLIC_API_URL ?? 'http://localhost:3001';
  const icsUrl = `${apiUrl}/api/share/${event.shareSlug}/calendar.ics`;

  return (
    <PageShell brand={event.brand} title={event.title} subline={event.creator.name ?? undefined}>
      {/* Hero */}
      <motion.header
        initial={{ opacity: 0, y: 8 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.32, ease: [0.2, 0, 0, 1] }}
      >
        <Eyebrow>{titleCase(event.eventType)}</Eyebrow>
        <h1 className="font-sans text-5xl font-bold leading-[1.05] tracking-tight text-ink sm:text-6xl">
          {event.title}
        </h1>

        <div className="mt-6 flex flex-wrap items-center gap-x-6 gap-y-2 font-sans text-md text-ink-soft">
          <span className="inline-flex items-center gap-2">
            <Calendar className="h-4 w-4 text-ink-muted" /> {formatDate(event.scheduledDate)}
          </span>
          {event.creator.name && (
            <span className="text-ink-muted">Organized by {event.creator.name}</span>
          )}
          {/* Phase 7·F — public rating badge. The api gates on `ratingVisible`,
              so any non-null `ratingAvg` means the creator opted in (and has
              at least one review). RatingBadge itself returns null when count=0. */}
          <RatingBadge avg={event.creator.ratingAvg ?? null} count={event.creator.ratingCount ?? 0} />
        </div>

        {event.description && (
          <p className="mt-6 max-w-2xl font-serif text-lg leading-relaxed text-ink-soft">
            {event.description}
          </p>
        )}

        <div className="mt-8 flex flex-wrap gap-3 print:hidden">
          <Button asChild>
            <a href={icsUrl} download>
              <Download className="h-4 w-4" /> Add to calendar
            </a>
          </Button>
        </div>
      </motion.header>

      {/* Decisions */}
      <motion.section
        initial={{ opacity: 0, y: 8 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.32, ease: [0.2, 0, 0, 1], delay: 0.1 }}
        className="mt-16"
      >
        <h2 className="font-sans text-2xl font-bold tracking-tight">The plan</h2>
        <p className="mt-2 font-serif text-md text-ink-soft">
          Decided together, locked once agreed.
        </p>

        {event.decisions.length === 0 ? (
          <div className="mt-6 rounded-md border-2 border-dashed border-rule bg-bg-soft p-12 text-center">
            <p className="font-sans text-md text-ink-muted">
              No segments to show yet. (This shouldn't happen on a published event — let the organizer know.)
            </p>
          </div>
        ) : (
          <ul className="mt-6 space-y-3">
            {event.decisions.map((decision, i) => (
              <DecisionRow key={decision.id} decision={decision} index={i} />
            ))}
          </ul>
        )}
      </motion.section>

      <footer className="mt-16 border-t border-rule pt-8 font-sans text-sm text-ink-muted print:mt-8">
        <p>
          Decided collaboratively with EPDEMA — Event Planning Decision Making Assistant. {' '}
          <span className="print:hidden">Plan something yourself at <a href="/" className="link">epdema.com</a>.</span>
        </p>
      </footer>
    </PageShell>
  );
}

function DecisionRow({ decision, index }: { decision: PublicDecisionDto; index: number }) {
  const Icon = segmentIcon(decision.segmentType);
  const value = decision.value ?? {};
  return (
    <motion.li
      initial={{ opacity: 0, y: 6 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.28, ease: [0.2, 0, 0, 1], delay: 0.05 * index }}
      className="rounded-md border border-rule bg-bg p-6"
    >
      <div className="flex items-start gap-4">
        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-bg-soft text-accent">
          <Icon className="h-5 w-5" strokeWidth={1.75} />
        </div>
        <div className="min-w-0 flex-1">
          <p className="font-sans text-xs uppercase tracking-[0.14em] text-ink-muted">
            {decision.title}
          </p>
          <p className="mt-1 font-serif text-2xl text-ink">
            {value.summary || <span className="text-ink-muted italic">(no summary)</span>}
          </p>
          {value.notes && (
            <p className="mt-2 font-serif text-md text-ink-soft">{value.notes}</p>
          )}
        </div>
        <CheckCircle2 className="mt-1 h-5 w-5 shrink-0 text-success" aria-hidden />
      </div>
    </motion.li>
  );
}

function PageShell({
  children,
  brand,
  title,
  subline,
}: {
  children: React.ReactNode;
  brand?: PublicShareDto['brand'];
  title?: string;
  subline?: string;
}) {
  return (
    <div className="min-h-screen bg-bg">
      <header className="border-b border-rule print:hidden">
        <div className="container-page flex h-16 items-center">
          <Brand />
        </div>
      </header>
      <BrandedShell brand={brand ?? null} title={title} subline={subline}>
        <main className="container-narrow py-16 sm:py-24 print:py-0">{children}</main>
      </BrandedShell>
    </div>
  );
}
