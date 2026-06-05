/**
 * Phase 7·C — Interactive 1-5 star input.
 *
 * Keyboard-accessible: each star is a button so Tab cycles through them and
 * Enter/Space selects. Mouse users get a hover preview that the keyboard path
 * doesn't (would be misleading on focus).
 *
 * Controlled component. Pass `value` (0 = nothing chosen yet) + `onChange`
 * and the parent owns state. The form below this is what calls the api.
 */

'use client';

import { useState } from 'react';
import { Star } from 'lucide-react';

import { cn } from '@/lib/cn';

export interface StarRatingProps {
  value: number;
  onChange: (next: number) => void;
  disabled?: boolean;
  /** Visible label that screen readers and the eyebrow above the stars share.
   *  Defaults to "Rating" — override for context-specific copy. */
  label?: string;
}

export function StarRating({
  value,
  onChange,
  disabled = false,
  label = 'Rating',
}: StarRatingProps) {
  const [hover, setHover] = useState<number>(0);

  // Display value: hover wins over committed value (only on mouse interaction).
  const display = hover || value;

  return (
    <fieldset
      className="space-y-2"
      // Disable wraps the whole group so individual buttons fall out of the
      // tab order without us hand-tracking each.
      disabled={disabled}
    >
      <legend className="font-sans text-xs uppercase tracking-[0.14em] text-ink-muted">
        {label}
      </legend>
      <div
        className="inline-flex items-center gap-1"
        onMouseLeave={() => setHover(0)}
        role="radiogroup"
        aria-label={label}
      >
        {[1, 2, 3, 4, 5].map((n) => {
          const filled = n <= display;
          return (
            <button
              key={n}
              type="button"
              role="radio"
              aria-checked={value === n}
              aria-label={`${n} ${n === 1 ? 'star' : 'stars'}`}
              onClick={() => onChange(n)}
              onMouseEnter={() => setHover(n)}
              onFocus={() => setHover(n)}
              onBlur={() => setHover(0)}
              className={cn(
                'rounded p-1 transition-colors',
                'focus:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2 focus-visible:ring-offset-bg',
                disabled ? 'cursor-not-allowed opacity-50' : 'cursor-pointer hover:bg-bg-soft',
              )}
            >
              <Star
                className={cn(
                  'h-7 w-7 transition-colors',
                  filled ? 'fill-accent text-accent' : 'text-ink-muted',
                )}
                strokeWidth={1.5}
              />
            </button>
          );
        })}
        {display > 0 && (
          <span className="ml-3 font-sans text-sm text-ink-soft" aria-live="polite">
            {display} / 5
          </span>
        )}
      </div>
    </fieldset>
  );
}
