import { cn } from '@/lib/cn';

export function FormError({ children, className }: { children?: React.ReactNode; className?: string }) {
  if (!children) return null;
  return (
    <p className={cn('mt-2 font-sans text-sm text-danger', className)} role="alert">
      {children}
    </p>
  );
}

export function FormErrorBanner({ children }: { children?: React.ReactNode }) {
  if (!children) return null;
  return (
    <div
      className="rounded border border-danger/30 bg-danger/5 px-4 py-3 font-sans text-sm text-danger"
      role="alert"
    >
      {children}
    </div>
  );
}
