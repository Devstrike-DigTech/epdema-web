'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useSession, signOut } from '@/lib/auth-client';
import { Brand } from '@/components/brand';
import { Button } from '@/components/ui/button';

export default function DashboardLayout({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const { data: session, isPending } = useSession();

  // Soft client-side redirect — server-side middleware coming in Phase 2
  if (!isPending && !session) {
    if (typeof window !== 'undefined') {
      router.replace('/sign-in');
    }
    return null;
  }

  async function handleSignOut() {
    await signOut();
    router.replace('/');
  }

  return (
    <div className="min-h-screen bg-bg">
      <header className="border-b border-rule bg-bg">
        <div className="container-page flex h-16 items-center justify-between">
          <div className="flex items-center gap-6">
            <Brand href="/dashboard" />
            <nav className="hidden gap-4 sm:flex">
              <Link href="/dashboard" className="font-sans text-sm text-ink-soft transition-colors hover:text-ink">
                Dashboard
              </Link>
              <Link href="/events" className="font-sans text-sm text-ink-soft transition-colors hover:text-ink">
                Events
              </Link>
              <Link href="/settings" className="font-sans text-sm text-ink-soft transition-colors hover:text-ink">
                Settings
              </Link>
            </nav>
          </div>
          <div className="flex items-center gap-4">
            {session?.user && (
              <span className="hidden font-sans text-sm text-ink-muted sm:inline">
                {session.user.email}
              </span>
            )}
            <Button variant="ghost" size="sm" onClick={handleSignOut}>
              Sign out
            </Button>
          </div>
        </div>
      </header>
      <main className="container-page py-16">{children}</main>
      <footer className="border-t border-rule">
        <div className="container-page flex h-16 items-center justify-between font-sans text-sm text-ink-muted">
          <span>© 2026 Luomy</span>
          <Link href="/" className="link">Home</Link>
        </div>
      </footer>
    </div>
  );
}
