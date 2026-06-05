'use client';

import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import { Check } from 'lucide-react';
import * as React from 'react';
import { cn } from '@/lib/cn';

interface LockSweepProps {
  /** When this transitions from false → true, the celebration plays once. */
  locked: boolean;
  children: React.ReactNode;
  className?: string;
  /** Show the small "Decided" pill in the top-right after locking. Default true. */
  showBadge?: boolean;
}

/**
 * Plays a one-shot saffron sweep across its child when `locked` becomes true.
 *
 * This is THE motion moment in EPDEMA — the instant a segment converges.
 * Designed to be felt for ~700ms, then leave a subtle saffron border behind so
 * the locked state is legible at a glance.
 *
 * Respects `prefers-reduced-motion`: degrades to an instant border change + badge,
 * no sweep, no scale, no opacity tween.
 *
 * Usage:
 *   <LockSweep locked={segment.state === 'locked'}>
 *     <SegmentCard ... />
 *   </LockSweep>
 */
export function LockSweep({ locked, children, className, showBadge = true }: LockSweepProps) {
  const reduce = useReducedMotion();
  const [showSweep, setShowSweep] = React.useState(false);
  const wasLocked = React.useRef(locked);

  // Trigger the sweep on every rising edge of `locked` (false → true).
  // Falling edge resets so a later re-lock replays the celebration.
  React.useEffect(() => {
    const justLocked = locked && !wasLocked.current;
    wasLocked.current = locked;

    if (justLocked && !reduce) {
      setShowSweep(true);
      const t = setTimeout(() => setShowSweep(false), 700);
      return () => clearTimeout(t);
    }
  }, [locked, reduce]);

  return (
    <motion.div
      className={cn(
        'relative overflow-hidden rounded-md transition-colors duration-base',
        locked && 'ring-1 ring-accent ring-offset-0',
        className,
      )}
      animate={showSweep && !reduce ? { scale: [1, 1.012, 1] } : undefined}
      transition={{ duration: 0.45, ease: [0.2, 0, 0, 1] }}
    >
      {children}

      {/* Saffron wipe — diagonal gradient that sweeps left-to-right */}
      <AnimatePresence>
        {showSweep && (
          <motion.div
            aria-hidden
            initial={{ x: '-110%', opacity: 0.9 }}
            animate={{ x: '110%', opacity: 0.0 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.7, ease: [0, 0, 0, 1] }}
            className="pointer-events-none absolute inset-0 -skew-x-12 bg-gradient-to-r from-transparent via-accent/40 to-transparent"
          />
        )}
      </AnimatePresence>

      {/* "Decided" badge */}
      {showBadge && (
        <AnimatePresence>
          {locked && (
            <motion.div
              initial={reduce ? false : { opacity: 0, y: -4, scale: 0.92 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: -4 }}
              transition={{ delay: reduce ? 0 : 0.25, duration: 0.32, ease: [0.2, 0, 0, 1] }}
              className="absolute right-3 top-3 inline-flex items-center gap-1 rounded-full bg-accent px-2.5 py-1 font-sans text-xs font-semibold text-ink shadow-sm"
            >
              <Check className="h-3 w-3" strokeWidth={3} aria-hidden />
              Decided
            </motion.div>
          )}
        </AnimatePresence>
      )}
    </motion.div>
  );
}
