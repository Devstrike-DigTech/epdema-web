'use client';

import { useEffect, useState } from 'react';
import { useParams } from 'next/navigation';
import Link from 'next/link';
import { Calendar, Users, Mail, Sparkles, MapPin, ArrowLeft } from 'lucide-react';

import { api, ApiError } from '@/lib/api-client';
import type { EventDto } from '@/lib/api-types';
import { formatDate, formatNaira, titleCase } from '@/lib/format';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { Eyebrow } from '@/components/brand';
import { PublishPanel } from '@/components/events/publish-panel';
import { EventReviewsPanel } from '@/components/reviews/event-reviews-panel';
import dynamic from 'next/dynamic';

/**
 * Phase 6·E — holiday/conflict scan strip. Lazy-loaded because the add-on
 * minority of beta users won't render anything but a quiet upsell card,
 * and the strip pulls in framer-motion + lucide icons not used elsewhere
 * on this route.
 */
const HolidayWarningsStrip = dynamic(
  () =>
    import('@/components/holiday-scanner/holiday-warnings-strip').then(
      (m) => m.HolidayWarningsStrip,
    ),
  { ssr: false },
);

export default function EventDetailPage() {
  const params = useParams<{ id: string }>();
  const [event, setEvent] = useState<EventDto | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!params.id) return;
    void (async () => {
      try {
        const e = await api<EventDto>(`/events/${params.id}`);
        setEvent(e);
      } catch (err) {
        setError(err instanceof ApiError ? err.message : 'Failed to load event');
      }
    })();
  }, [params.id]);

  if (error) {
    return (
      <div className="space-y-6">
        <Link href="/events" className="link inline-flex items-center gap-1 font-sans text-sm">
          <ArrowLeft className="h-4 w-4" /> Back to events
        </Link>
        <div className="rounded border border-danger/30 bg-danger/5 px-4 py-3 font-sans text-sm text-danger">
          {error}
        </div>
      </div>
    );
  }

  if (!event) {
    return (
      <div className="space-y-6">
        <Skeleton className="h-6 w-40" />
        <Skeleton className="h-12 w-2/3" />
        <div className="grid gap-4 sm:grid-cols-2">
          <Skeleton className="h-40" />
          <Skeleton className="h-40" />
        </div>
      </div>
    );
  }

  const features = event.features;
  const maxPlanning = features.planning?.maxMembers;
  const maxInvitees = features.invitees?.maxInvitees;

  return (
    <div className="space-y-10">
      <Link href="/events" className="link inline-flex items-center gap-1 font-sans text-sm">
        <ArrowLeft className="h-4 w-4" /> Back to events
      </Link>

      <header>
        <Eyebrow>{titleCase(event.eventType)}</Eyebrow>
        <h1 className="font-sans text-4xl font-bold tracking-tight">{event.title}</h1>
        {event.description && (
          <p className="mt-3 max-w-2xl font-serif text-md text-ink-soft">{event.description}</p>
        )}

        <div className="mt-6 flex flex-wrap gap-x-6 gap-y-2 font-sans text-sm text-ink-soft">
          <span className="inline-flex items-center gap-2">
            <Calendar className="h-4 w-4 text-ink-muted" /> {formatDate(event.scheduledDate)}
          </span>
          {event.tierSlug && (
            <span className="inline-flex items-center gap-2">
              <Sparkles className="h-4 w-4 text-accent" /> {titleCase(event.tierSlug)} tier
            </span>
          )}
          <StateBadge state={event.state} />
        </div>
      </header>

      <section className="grid gap-4 sm:grid-cols-3">
        <StatCard
          icon={<Users className="h-5 w-5 text-accent" />}
          label="Planning members"
          value={maxPlanning === null ? 'Unlimited' : String(maxPlanning ?? '—')}
        />
        <StatCard
          icon={<Mail className="h-5 w-5 text-accent" />}
          label="Event invitees"
          value={maxInvitees === null ? 'Unlimited' : (maxInvitees?.toLocaleString() ?? '—')}
        />
        <StatCard
          icon={<MapPin className="h-5 w-5 text-accent" />}
          label="Vendor lookups"
          value={
            features.places?.enabled
              ? features.places.quota === null
                ? 'Unlimited'
                : String(features.places.quota ?? 0)
              : 'Not enabled'
          }
        />
      </section>

      <PublishPanel event={event} onChanged={setEvent} />

      <HolidayWarningsStrip event={event} />

      <EventReviewsPanel event={event} />

      <Card>
        <CardHeader>
          <CardTitle className="text-2xl">Planning room</CardTitle>
          <CardDescription>
            The segments below were auto-created from your event type and tier cap.
            Open the room to start deciding.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <p className="font-serif text-md text-ink-soft">
            Open the room to propose, object, and lock segments. Invite your planning members
            from the Members page.
          </p>
          <div className="mt-4 flex flex-wrap gap-3">
            <Button asChild>
              <Link href={`/events/${event.id}/room`}>Open planning room</Link>
            </Button>
            <Button asChild variant="secondary">
              <Link href={`/events/${event.id}/members`}>Manage members</Link>
            </Button>
            <Button asChild variant="secondary">
              <Link href={`/events/${event.id}/invitees`}>Manage invitees</Link>
            </Button>
          </div>
          <p className="mt-4 font-sans text-sm text-ink-muted">
            Members <em>decide</em> together — invitees <em>attend</em>. The two lists are
            kept separate so you can plan with a small group and invite a larger one.
          </p>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="text-2xl">Active features</CardTitle>
          <CardDescription>What this tier + your add-ons unlocked.</CardDescription>
        </CardHeader>
        <CardContent>
          <pre className="overflow-x-auto rounded bg-bg-code p-4 font-mono text-xs text-ink-soft">
            {JSON.stringify(features, null, 2)}
          </pre>
        </CardContent>
      </Card>

      {event.addons.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle className="text-2xl">Purchased add-ons</CardTitle>
          </CardHeader>
          <CardContent>
            <ul className="divide-y divide-rule">
              {event.addons.map((a) => (
                <li key={a.slug} className="py-3 font-sans text-md text-ink">
                  {a.slug}
                </li>
              ))}
            </ul>
          </CardContent>
        </Card>
      )}
    </div>
  );
}

function StateBadge({ state }: { state: string }) {
  return (
    <span className="inline-flex items-center rounded-full border border-rule bg-bg-soft px-3 py-0.5 font-sans text-xs font-medium text-ink-soft">
      {titleCase(state.replace('_', ' '))}
    </span>
  );
}

function StatCard({
  icon,
  label,
  value,
}: {
  icon: React.ReactNode;
  label: string;
  value: string;
}) {
  return (
    <div className="rounded-md border border-rule bg-bg p-5">
      <div className="flex items-center gap-3">
        {icon}
        <p className="font-sans text-xs uppercase tracking-[0.14em] text-ink-muted">{label}</p>
      </div>
      <p className="mt-2 font-sans text-2xl font-bold text-ink">{value}</p>
    </div>
  );
}
