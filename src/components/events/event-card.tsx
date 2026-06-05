import Link from 'next/link';
import { Calendar } from 'lucide-react';
import type { EventDto, EventState } from '@/lib/api-types';
import { formatDate, titleCase } from '@/lib/format';
import { cn } from '@/lib/cn';

const STATE_TONE: Record<EventState, { label: string; chip: string }> = {
  draft:           { label: 'Draft',           chip: 'bg-bg-soft text-ink-soft border-rule' },
  payment_pending: { label: 'Awaiting payment', chip: 'bg-warning/10 text-warning border-warning/30' },
  provisioned:     { label: 'Ready to plan',    chip: 'bg-accent/15 text-accent-ink border-accent/30' },
  planning:        { label: 'Planning',         chip: 'bg-accent/15 text-accent-ink border-accent/30' },
  locked:          { label: 'Locked',           chip: 'bg-success/10 text-success-ink border-success/30' },
  published:       { label: 'Published',        chip: 'bg-success/10 text-success-ink border-success/30' },
  past:            { label: 'Past',             chip: 'bg-bg-soft text-ink-muted border-rule' },
  archived:        { label: 'Archived',         chip: 'bg-bg-soft text-ink-muted border-rule' },
  refunded:        { label: 'Refunded',         chip: 'bg-danger/10 text-danger-ink border-danger/30' },
};

export function EventCard({ event }: { event: EventDto }) {
  const tone = STATE_TONE[event.state];
  return (
    <Link
      href={`/events/${event.id}`}
      className="group block rounded-md border border-rule bg-bg p-6 transition-all duration-base hover:-translate-y-0.5 hover:border-accent hover:shadow-md"
    >
      <div className="flex items-start justify-between gap-3">
        <p className="font-sans text-xs uppercase tracking-[0.14em] text-ink-muted">
          {titleCase(event.eventType)}
        </p>
        <span
          className={cn(
            'inline-flex shrink-0 items-center rounded-full border px-2.5 py-0.5 font-sans text-xs font-medium',
            tone.chip,
          )}
        >
          {tone.label}
        </span>
      </div>
      <h3 className="mt-2 font-sans text-xl font-bold text-ink group-hover:text-accent-ink">
        {event.title}
      </h3>
      <div className="mt-4 flex items-center gap-2 font-sans text-sm text-ink-soft">
        <Calendar className="h-4 w-4 text-ink-muted" aria-hidden />
        {formatDate(event.scheduledDate)}
      </div>
      {event.tierSlug && (
        <p className="mt-3 font-sans text-xs text-ink-muted">Tier: {titleCase(event.tierSlug)}</p>
      )}
    </Link>
  );
}
