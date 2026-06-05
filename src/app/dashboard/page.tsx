'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { motion } from 'framer-motion';
import { Plus } from 'lucide-react';

import { useSession } from '@/lib/auth-client';
import { api, ApiError } from '@/lib/api-client';
import type { EventDto } from '@/lib/api-types';
import { formatDate, titleCase } from '@/lib/format';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { Eyebrow } from '@/components/brand';
import { EventCard } from '@/components/events/event-card';
import { RatingBadge } from '@/components/reviews/rating-badge';

interface MeResponse {
  id: string;
  email: string;
  name: string | null;
  profile: {
    displayName: string | null;
    /** Phase 7 — rolling rating across all of this user's past events.
     *  Decimal-as-string (Prisma serializes Decimal → string). */
    ratingAvg?: string | null;
    ratingCount?: number;
  };
}

export default function DashboardPage() {
  const { data: session } = useSession();
  const [me, setMe] = useState<MeResponse | null>(null);
  const [events, setEvents] = useState<EventDto[] | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!session) return;
    void (async () => {
      try {
        const [meRes, eventsRes] = await Promise.all([
          api<MeResponse>('/users/me'),
          api<EventDto[]>('/events'),
        ]);
        setMe(meRes);
        setEvents(eventsRes);
      } catch (err) {
        setError(err instanceof ApiError ? err.message : 'Failed to load dashboard');
      }
    })();
  }, [session]);

  const greetingName =
    me?.name?.split(' ')[0] ||
    me?.profile?.displayName ||
    session?.user.email?.split('@')[0] ||
    'there';

  return (
    <motion.div
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.28, ease: [0.2, 0, 0, 1] }}
      className="space-y-12"
    >
      <header>
        <Eyebrow>Dashboard</Eyebrow>
        <h1 className="font-sans text-4xl font-bold tracking-tight">
          Hello, <span className="text-accent">{greetingName}</span>.
        </h1>
        <p className="mt-3 max-w-xl font-serif text-md text-ink-soft">
          {events && events.length > 0
            ? `You have ${events.length} ${events.length === 1 ? 'event' : 'events'} in flight. Open one to keep planning, or start something new.`
            : 'Ready to plan something? Start a new event and EPDEMA will walk you and your group to a single agreed plan, one decision at a time.'}
        </p>
        {/* Phase 7·C — surface the creator's rolling rating so they see their own
            reputation at a glance. Renders nothing when there are zero reviews. */}
        {me?.profile?.ratingCount && me.profile.ratingCount > 0 ? (
          <div className="mt-5">
            <RatingBadge
              size="large"
              avg={me.profile.ratingAvg ?? null}
              count={me.profile.ratingCount}
            />
          </div>
        ) : null}
      </header>

      {error && (
        <div className="rounded border border-danger/30 bg-danger/5 px-4 py-3 font-sans text-sm text-danger">
          {error}
        </div>
      )}

      <section>
        <div className="mb-6 flex items-end justify-between">
          <div>
            <h2 className="font-sans text-2xl font-bold tracking-tight">Your events</h2>
            <p className="mt-1 font-sans text-sm text-ink-muted">
              Drafts, in-progress, and published events you've created.
            </p>
          </div>
          <Button asChild>
            <Link href="/events/new">
              <Plus className="h-4 w-4" /> New event
            </Link>
          </Button>
        </div>

        {events === null ? (
          <div className="grid gap-4 sm:grid-cols-2">
            <Skeleton className="h-40" />
            <Skeleton className="h-40" />
          </div>
        ) : events.length === 0 ? (
          <EmptyEventsState />
        ) : (
          <div className="grid gap-4 sm:grid-cols-2">
            {events.map((evt) => (
              <EventCard key={evt.id} event={evt} />
            ))}
          </div>
        )}
      </section>
    </motion.div>
  );
}

function EmptyEventsState() {
  return (
    <div className="rounded-md border-2 border-dashed border-rule bg-bg-soft p-12 text-center">
      <p className="font-sans text-lg text-ink">No events yet.</p>
      <p className="mx-auto mt-2 max-w-md font-serif text-md text-ink-soft">
        Start with the Free tier to try the protocol with a small group. You can upgrade
        the tier any time before you publish.
      </p>
      <Button asChild className="mt-6" size="lg">
        <Link href="/events/new">
          <Plus className="h-4 w-4" /> Create your first event
        </Link>
      </Button>
    </div>
  );
}
