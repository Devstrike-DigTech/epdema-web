'use client';

import * as React from 'react';
import { Check } from 'lucide-react';
import { cn } from '@/lib/cn';

interface RadioCardProps {
  selected: boolean;
  onSelect: () => void;
  children: React.ReactNode;
  className?: string;
  /** Accent ring + corner check are saffron. */
  highlight?: boolean;
}

/**
 * Large card-style radio. Used for tier selection.
 * Click-anywhere-on-card semantics; keyboard accessible.
 */
export function RadioCard({ selected, onSelect, children, className, highlight = true }: RadioCardProps) {
  return (
    <button
      type="button"
      role="radio"
      aria-checked={selected}
      onClick={onSelect}
      onKeyDown={(e) => {
        if (e.key === ' ' || e.key === 'Enter') {
          e.preventDefault();
          onSelect();
        }
      }}
      className={cn(
        'group relative w-full rounded-md border-2 bg-bg p-6 text-left transition-all duration-base ease-standard',
        'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2',
        selected && highlight
          ? 'border-accent shadow-md'
          : 'border-rule hover:border-ink-faint hover:shadow-sm',
        className,
      )}
    >
      {selected && highlight && (
        <span
          aria-hidden
          className="absolute right-4 top-4 inline-flex h-6 w-6 items-center justify-center rounded-full bg-accent text-ink shadow-sm"
        >
          <Check className="h-4 w-4" strokeWidth={3} />
        </span>
      )}
      {children}
    </button>
  );
}
