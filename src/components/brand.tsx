import Link from 'next/link';
import { cn } from '@/lib/cn';

export function Brand({ className, href = '/' }: { className?: string; href?: string }) {
  return (
    <Link
      href={href}
      className={cn(
        'inline-flex items-center gap-2 font-sans font-bold tracking-tight text-ink transition-colors hover:text-accent',
        className,
      )}
    >
      <span
        aria-hidden
        className="inline-flex h-6 w-6 items-center justify-center rounded bg-accent font-serif text-sm font-bold text-ink"
      >
        E
      </span>
      <span className="text-lg">EPDEMA</span>
    </Link>
  );
}

export function Eyebrow({ children }: { children: React.ReactNode }) {
  return (
    <p className="mb-3 font-sans text-xs uppercase tracking-[0.14em] text-accent">{children}</p>
  );
}
