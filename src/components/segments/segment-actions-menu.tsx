'use client';

import * as React from 'react';
import * as DropdownMenu from '@radix-ui/react-dropdown-menu';
import { motion } from 'framer-motion';
import { MoreVertical, Pencil, Trash2 } from 'lucide-react';

import { cn } from '@/lib/cn';

interface SegmentActionsMenuProps {
  onEdit: () => void;
  onDelete: () => void;
  /** Disable when the segment is locked. */
  canDelete: boolean;
  deleteReason?: string;
}

/**
 * Three-dot menu shown on segment cards in admin mode.
 * Built on Radix Dropdown Menu for keyboard + screen-reader nav.
 */
export function SegmentActionsMenu({
  onEdit,
  onDelete,
  canDelete,
  deleteReason,
}: SegmentActionsMenuProps) {
  return (
    <DropdownMenu.Root>
      <DropdownMenu.Trigger asChild>
        <button
          type="button"
          aria-label="Segment actions"
          onClick={(e) => e.stopPropagation()}
          className="rounded-full p-1.5 text-ink-muted transition-colors hover:bg-bg-soft hover:text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"
        >
          <MoreVertical className="h-4 w-4" />
        </button>
      </DropdownMenu.Trigger>

      <DropdownMenu.Portal>
        <DropdownMenu.Content
          asChild
          align="end"
          sideOffset={4}
          onCloseAutoFocus={(e) => e.preventDefault()}
        >
          <motion.div
            initial={{ opacity: 0, y: -4 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.14, ease: [0.2, 0, 0, 1] }}
            // Stop synthetic-event bubble at the menu boundary. Without this,
            // React events from items inside this Portal still propagate
            // through the component tree to the card's onClick. Native DOM
            // events don't bubble across portals; React synthetic events do.
            onClick={(e) => e.stopPropagation()}
            onPointerDown={(e) => e.stopPropagation()}
            className="z-50 min-w-[160px] rounded-md border border-rule bg-bg p-1 font-sans text-sm shadow-md"
          >
            <DropdownMenu.Item
              onSelect={() => onEdit()}
              onClick={(e) => e.stopPropagation()}
              className={cn(
                'flex w-full cursor-pointer items-center gap-2 rounded px-2.5 py-2 text-ink outline-none',
                'data-[highlighted]:bg-bg-soft data-[highlighted]:text-ink',
              )}
            >
              <Pencil className="h-3.5 w-3.5 text-ink-muted" /> Edit
            </DropdownMenu.Item>
            <DropdownMenu.Item
              disabled={!canDelete}
              onSelect={() => canDelete && onDelete()}
              onClick={(e) => e.stopPropagation()}
              title={!canDelete && deleteReason ? deleteReason : undefined}
              className={cn(
                'flex w-full items-center gap-2 rounded px-2.5 py-2 outline-none',
                canDelete
                  ? 'cursor-pointer text-danger data-[highlighted]:bg-danger/10'
                  : 'cursor-not-allowed text-ink-muted opacity-50',
              )}
            >
              <Trash2 className="h-3.5 w-3.5" /> Delete
            </DropdownMenu.Item>
          </motion.div>
        </DropdownMenu.Content>
      </DropdownMenu.Portal>
    </DropdownMenu.Root>
  );
}
