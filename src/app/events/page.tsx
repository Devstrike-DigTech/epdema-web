'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { Plus } from 'lucide-react';

import { api, ApiError } from '@/lib/api-client';
import type { EventDto } from '@/lib/api-types';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { Eyebrow } from '@/components/brand';
import { EventCard } from '@/components/events/event-card';

export default function EventsPage() {
  const [events, setEvents] = useState<EventDto[] | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    void (async () => {
      try {
        const res = await api<EventDto[]>('/events');
        setEvents(res);
      } catch (err) {
        setError(err instanceof ApiError ? err.message : 'Failed to load events');
      }
    })();
  }, []);

  return (
    <div className="space-y-10">
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <Eyebrow>Your events</Eyebrow>
          <h1 className="font-sans text-4xl font-bold tracking-tight">Events</h1>
          <p className="mt-2 max-w-xl font-serif text-md text-ink-soft">
            Everything you've ever started planning. Drafts, in-progress, published, archived.
          </p>
        </div>
        <Button asChild>
          <Link href="/events/new">
            <Plus className="h-4 w-4" /> New event
          </Link>
        </Button>
      </header>

      {error && (
        <div className="rounded border border-danger/30 bg-danger/5 px-4 py-3 font-sans text-sm text-danger">
          {error}
        </div>
      )}

      {events === null ? (
        <div className="grid gap-4 sm:grid-cols-2">
          {Array.from({ length: 4 }).map((_, i) => (
            <Skeleton key={i} className="h-40" />
          ))}
        </div>
      ) : events.length === 0 ? (
        <div className="rounded-md border-2 border-dashed border-rule bg-bg-soft p-12 text-center">
          <p className="font-sans text-lg text-ink">No events yet.</p>
          <p className="mx-auto mt-2 max-w-md font-serif text-md text-ink-soft">
            Try the Free tier with a small group, or jump straight to a Production-grade plan
            for the real thing.
          </p>
          <Button asChild className="mt-6" size="lg">
            <Link href="/events/new">
              <Plus className="h-4 w-4" /> Create your first event
            </Link>
          </Button>
        </div>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {events.map((evt) => (
            <EventCard key={evt.id} event={evt} />
          ))}
        </div>
      )}
    </div>
  );
}
