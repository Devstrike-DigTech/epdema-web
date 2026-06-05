'use client';

import * as React from 'react';
import { Check } from 'lucide-react';
import { cn } from '@/lib/cn';

interface CheckboxCardProps {
  checked: boolean;
  onToggle: () => void;
  children: React.ReactNode;
  className?: string;
}

/**
 * Click-anywhere multi-select card. Used for add-ons.
 */
export function CheckboxCard({ checked, onToggle, children, className }: CheckboxCardProps) {
  return (
    <button
      type="button"
      role="checkbox"
      aria-checked={checked}
      onClick={onToggle}
      className={cn(
        'group relative w-full rounded-md border bg-bg p-5 text-left transition-all duration-base ease-standard',
        'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2',
        checked
          ? 'border-accent bg-accent/5 shadow-sm'
          : 'border-rule hover:border-ink-faint',
        className,
      )}
    >
      <span
        aria-hidden
        className={cn(
          'absolute right-4 top-4 inline-flex h-5 w-5 items-center justify-center rounded border-2 transition-colors',
          checked ? 'border-accent bg-accent text-ink' : 'border-rule bg-bg',
        )}
      >
        {checked && <Check className="h-3.5 w-3.5" strokeWidth={3} />}
      </span>
      <div className="pr-8">{children}</div>
    </button>
  );
}
