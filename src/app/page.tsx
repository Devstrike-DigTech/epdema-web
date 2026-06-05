import Link from 'next/link';
import { Brand, Eyebrow } from '@/components/brand';
import { Button } from '@/components/ui/button';

export default function LandingPage() {
  return (
    <div className="min-h-screen bg-bg">
      {/* Header */}
      <header className="border-b border-rule">
        <div className="container-page flex h-16 items-center justify-between">
          <Brand />
          <nav className="flex items-center gap-4">
            <Link href="/sign-in" className="font-sans text-sm text-ink-soft transition-colors hover:text-ink">
              Sign in
            </Link>
            <Button asChild size="sm">
              <Link href="/sign-up">Get started</Link>
            </Button>
          </nav>
        </div>
      </header>

      {/* Hero */}
      <main className="container-page pb-24 pt-20 sm:pt-28">
        <div className="max-w-3xl">
          <Eyebrow>Event Planning Decision Making Assistant</Eyebrow>
          <h1 className="font-sans text-5xl font-bold leading-[1.05] tracking-tight text-ink sm:text-6xl">
            Plan together.
            <br />
            <span className="text-accent">Decide once.</span>
          </h1>
          <p className="mt-6 max-w-2xl font-serif text-lg leading-relaxed text-ink-soft">
            Group chats capture conversation. EPDEMA captures commitment. Convert competing
            suggestions — venue, date, budget, vendors — into one locked, shareable plan,
            one decision at a time.
          </p>
          <div className="mt-10 flex flex-wrap gap-4">
            <Button asChild size="lg">
              <Link href="/sign-up">Start a free event</Link>
            </Button>
            <Button asChild size="lg" variant="secondary">
              <Link href="/sign-in">I already have an account</Link>
            </Button>
          </div>
          <p className="mt-6 font-sans text-sm text-ink-muted">
            Pay once per event &middot; no subscriptions &middot; starts at ₦0
          </p>
        </div>

        {/* Three-up pitch */}
        <section className="mt-24 grid gap-8 border-t border-rule pt-16 sm:grid-cols-3">
          <Pitch
            title="Segmented decisions"
            body="Break the event into venue, date, budget, agenda. Resolve each one before moving on."
          />
          <Pitch
            title="Lock what's decided"
            body="Once a segment converges, it locks. No re-litigation in the group chat tomorrow."
          />
          <Pitch
            title="One canonical plan"
            body="When every segment is decided, share a single link. Calendar, RSVP, reminders included."
          />
        </section>
      </main>

      <footer className="border-t border-rule">
        <div className="container-page flex h-16 items-center justify-between font-sans text-sm text-ink-muted">
          <span>© 2026 Luomy</span>
          <span>Made for groups that want to actually decide.</span>
        </div>
      </footer>
    </div>
  );
}

function Pitch({ title, body }: { title: string; body: string }) {
  return (
    <div>
      <h3 className="font-sans text-xl font-bold text-ink">{title}</h3>
      <p className="mt-2 font-serif text-md leading-relaxed text-ink-soft">{body}</p>
    </div>
  );
}
