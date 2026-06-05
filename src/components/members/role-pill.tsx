import { Crown, Eye, MessageSquare } from 'lucide-react';
import type { PlanningRole } from '@/lib/api-types';
import { cn } from '@/lib/cn';

const META: Record<PlanningRole, { label: string; icon: typeof Crown; cls: string }> = {
  admin:       { label: 'Admin',       icon: Crown,         cls: 'bg-accent/10 text-accent-ink border-accent/30' },
  contributor: { label: 'Contributor', icon: MessageSquare, cls: 'bg-bg-soft text-ink-soft border-rule' },
  observer:    { label: 'Observer',    icon: Eye,           cls: 'bg-bg-soft text-ink-muted border-rule' },
};

export function RolePill({ role, className }: { role: PlanningRole; className?: string }) {
  const m = META[role] ?? META.contributor;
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
