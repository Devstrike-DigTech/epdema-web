import { Check, CircleHelp, Clock, X } from 'lucide-react';
import type { RsvpStatus } from '@/lib/api-types';
import { cn } from '@/lib/cn';

const META: Record<RsvpStatus, { label: string; icon: typeof Check; cls: string }> = {
  pending: {
    label: 'Pending',
    icon: Clock,
    cls: 'bg-bg-soft text-ink-muted border-rule',
  },
  yes: {
    label: 'Going',
    icon: Check,
    cls: 'bg-success/10 text-success-ink border-success/30',
  },
  no: {
    label: "Can't make it",
    icon: X,
    cls: 'bg-danger/10 text-danger border-danger/30',
  },
  maybe: {
    label: 'Maybe',
    icon: CircleHelp,
    cls: 'bg-warning/10 text-warning-ink border-warning/30',
  },
};

export function RsvpStatusPill({
  status,
  className,
}: {
  status: RsvpStatus;
  className?: string;
}) {
  const m = META[status] ?? META.pending;
  const Icon = m.icon;
  return (
    <span
      className={cn(
        'inline-flex items-center gap-1 rounded-full border px-2 py-0.5 font-sans text-xs font-medium',
        m.cls,
        className,
      )}
    >
      <Icon className="h-3 w-3" strokeWidth={2.25} aria-hidden /> {m.label}
    </span>
  );
}
