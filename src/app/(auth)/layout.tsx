import Link from 'next/link';
import { Brand } from '@/components/brand';

export default function AuthLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="min-h-screen bg-bg-soft">
      <header className="border-b border-rule bg-bg">
        <div className="container-page flex h-16 items-center justify-between">
          <Brand />
          <Link
            href="/"
            className="font-sans text-sm text-ink-muted transition-colors hover:text-ink"
          >
            ← Home
          </Link>
        </div>
      </header>
      <main className="container-narrow flex min-h-[calc(100vh-4rem)] items-start justify-center py-16 sm:py-24">
        {children}
      </main>
    </div>
  );
}
