'use client';

import { motion } from 'framer-motion';
import { GripVertical } from 'lucide-react';
import type { SegmentDto, SegmentState } from '@/lib/api-types';
import { titleCase } from '@/lib/format';
import { cn } from '@/lib/cn';
import { LockSweep } from '@/components/motion/lock-sweep';
import { segmentIcon } from './segment-icons';
import { SegmentActionsMenu } from './segment-actions-menu';

const STATE_TONE: Record<SegmentState, { label: string; tone: string }> = {
  seeded:           { label: 'Not started',     tone: 'text-ink-muted bg-bg-soft border-rule' },
  open:             { label: 'Open',            tone: 'text-ink-soft bg-bg-soft border-rule' },
  proposed:         { label: 'Proposals in',    tone: 'text-accent-ink bg-accent/10 border-accent/30' },
  objected:         { label: 'Objected',        tone: 'text-warning-ink bg-warning/10 border-warning/30' },
  converging:       { label: 'Converging',      tone: 'text-accent-ink bg-accent/10 border-accent/30' },
  single_remaining: { label: 'One left',        tone: 'text-accent-ink bg-accent/15 border-accent/40' },
  locked:           { label: 'Locked',          tone: 'text-success-ink bg-success/10 border-success/30' },
};

interface SegmentCardProps {
  segment: SegmentDto;
  /** Optional click — opens segment detail. */
  onClick?: () => void;
  /** When true (admin + not reordering), show edit/delete menu + drag handle. */
  adminMode?: boolean;
  onEdit?: () => void;
  onDelete?: () => void;
  /** Visual drag-handle hint when wrapped in Reorder.Item. */
  showDragHandle?: boolean;
  /** Suppress the in-card mount animation — useful when the parent (Reorder) is already animating. */
  suppressMountAnimation?: boolean;
}

export function SegmentCard({
  segment,
  onClick,
  adminMode = false,
  onEdit,
  onDelete,
  showDragHandle = false,
  suppressMountAnimation = false,
}: SegmentCardProps) {
  const Icon = segmentIcon(segment.segmentType);
  const tone = STATE_TONE[segment.state] ?? STATE_TONE.open;
  const isLocked = segment.state === 'locked';
  const canDelete = !isLocked;
  const deleteReason = isLocked
    ? 'Unlock the segment first — deleting a locked segment would lose its decided answer.'
    : undefined;

  // The card is the primary click target. It's a div with role="button" rather
  // than an actual <button> so the admin actions menu (also a button) can live
  // inside without violating HTML nesting rules. Keyboard accessibility is
  // handled explicitly below (Enter / Space activate the click).
  const handleKey = onClick
    ? (e: React.KeyboardEvent<HTMLDivElement>) => {
        if (e.key === 'Enter' || e.key === ' ') {
          // Don't intercept keys when the focus is inside the inner menu button.
          if (e.target !== e.currentTarget) return;
          e.preventDefault();
          onClick();
        }
      }
    : undefined;

  const card = (
    <div
      className={cn(
        'group flex items-start gap-4 rounded-md border border-rule bg-bg p-5 text-left transition-all duration-base',
        onClick &&
          'cursor-pointer hover:-translate-y-0.5 hover:border-accent hover:shadow-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2',
      )}
      onClick={onClick}
      onKeyDown={handleKey}
      role={onClick ? 'button' : undefined}
      tabIndex={onClick ? 0 : undefined}
      aria-label={onClick ? `Open segment: ${segment.title}` : undefined}
    >
      {showDragHandle && (
        <span
          aria-hidden
          className="flex h-10 w-3 shrink-0 cursor-grab items-center justify-center text-ink-muted active:cursor-grabbing"
          title="Drag to reorder"
        >
          <GripVertical className="h-4 w-4" />
        </span>
      )}
      <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-bg-soft text-accent">
        <Icon className="h-5 w-5" strokeWidth={1.75} />
      </div>
      <div className="min-w-0 flex-1">
        <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
          <h3 className="font-sans text-lg font-bold text-ink">{segment.title}</h3>
          <span
            className={cn(
              'inline-flex items-center rounded-full border px-2 py-0.5 font-sans text-xs font-medium',
              tone.tone,
            )}
          >
            {tone.label}
          </span>
        </div>
        {segment.description && (
          <p className="mt-1 font-serif text-md text-ink-soft">{segment.description}</p>
        )}
        <p className="mt-2 font-sans text-xs text-ink-muted">
          {titleCase(segment.segmentType)} · position {segment.position + 1}
        </p>
      </div>
      {adminMode && onEdit && onDelete && (
        <div className="shrink-0">
          {/* Trigger has stopPropagation so clicks here don't bubble to the card. */}
          <SegmentActionsMenu
            onEdit={onEdit}
            onDelete={onDelete}
            canDelete={canDelete}
            deleteReason={deleteReason}
          />
        </div>
      )}
    </div>
  );

  if (suppressMountAnimation) {
    return (
      <LockSweep locked={isLocked} showBadge={isLocked}>
        {card}
      </LockSweep>
    );
  }

  return (
    <motion.div
      initial={{ opacity: 0, y: 6 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.28, ease: [0.2, 0, 0, 1], delay: segment.position * 0.04 }}
    >
      <LockSweep locked={isLocked} showBadge={isLocked}>
        {card}
      </LockSweep>
    </motion.div>
  );
}
