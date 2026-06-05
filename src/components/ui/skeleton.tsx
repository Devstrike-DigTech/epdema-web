import { cn } from '@/lib/cn';

/** Subtle pulsing placeholder. Respects prefers-reduced-motion via globals.css. */
export function Skeleton({ className }: { className?: string }) {
  return (
    <div
      aria-hidden
      className={cn('animate-pulse rounded bg-bg-soft', className)}
    />
  );
}
