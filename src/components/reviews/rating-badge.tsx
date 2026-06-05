/**
 * Phase 7·C — Display-only rating chip.
 *
 * Two sizes:
 *   - `compact` (default): inline use next to a creator name / event card chrome
 *   - `large`: hero-strip variant for the public share page header
 *
 * Rules:
 *   - `count === 0` renders `null` — we never want to flash "0.0★ (0)" on a
 *     creator who simply hasn't been reviewed yet. Callers decide whether to
 *     render an explanatory "No reviews yet" hint in that case.
 *   - `avg` accepts the api's Decimal-as-string OR a parsed number. Prisma
 *     Decimal serializes to a string, so the api side always returns a string;
 *     accepting both lets callers pass `Number(profile.ratingAvg)` if they
 *     already parsed it for a computation.
 *   - The badge is purely presentational. Interaction is in [StarRating].
 *
 * Visibility-rule note: this badge ONLY renders. The Phase 7·F
 * `ratingVisible` toggle is enforced by the api (public share serializer
 * omits the field entirely when the creator has it off), so this component
 * doesn't need to know about visibility — if the field is null/undefined,
 * we render nothing.
 */

import { Star } from 'lucide-react';

import { cn } from '@/lib/cn';

export interface RatingBadgeProps {
  /** Average rating. Pass `null`/`undefined` for "no rating yet". */
  avg: string | number | null | undefined;
  /** Total review count. `0` makes the whole component render `null`. */
  count: number;
  size?: 'compact' | 'large';
  /** When true, render a muted shell with "No reviews yet" instead of `null`.
   *  Use on the creator's own dashboard where the empty state is helpful;
   *  skip on third-party surfaces where silence is better. */
  showEmpty?: boolean;
  className?: string;
}

export function RatingBadge({
  avg,
  count,
  size = 'compact',
  showEmpty = false,
  className,
}: RatingBadgeProps) {
  const parsed = avg == null ? null : Number(avg);
  const hasRating = parsed != null && !Number.isNaN(parsed) && count > 0;

  if (!hasRating) {
    if (!showEmpty) return null;
    return (
      <span
        className={cn(
          'inline-flex items-center gap-1.5 font-sans text-ink-muted',
          size === 'large' ? 'text-md' : 'text-xs',
          className,
        )}
      >
        <Star className={cn(size === 'large' ? 'h-4 w-4' : 'h-3 w-3')} strokeWidth={1.75} />
        No reviews yet
      </span>
    );
  }

  // One decimal place; ".0" trimmed so 5.0 reads as 5.
  const display = parsed!.toFixed(1).replace(/\.0$/, '');

  if (size === 'large') {
    return (
      <div
        className={cn(
          'inline-flex items-center gap-3 rounded-md border border-rule bg-bg-soft px-4 py-2',
          className,
        )}
        aria-label={`Average rating ${display} from ${count} ${count === 1 ? 'review' : 'reviews'}`}
      >
        <Star className="h-5 w-5 fill-accent text-accent" strokeWidth={1.5} />
        <div className="font-sans">
          <span className="text-xl font-bold leading-none text-ink">{display}</span>
          <span className="ml-2 text-sm text-ink-muted">
            ({count} {count === 1 ? 'review' : 'reviews'})
          </span>
        </div>
      </div>
    );
  }

  return (
    <span
      className={cn(
        'inline-flex items-center gap-1 font-sans text-xs font-medium text-ink',
        className,
      )}
      aria-label={`${display} stars from ${count} ${count === 1 ? 'review' : 'reviews'}`}
    >
      <Star className="h-3.5 w-3.5 fill-accent text-accent" strokeWidth={1.5} />
      <span>{display}</span>
      <span className="text-ink-muted">({count})</span>
    </span>
  );
}
