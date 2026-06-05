'use client';

/**
 * Phase 7·C — Reviews panel on the event detail page.
 *
 * Behaviour matrix:
 *
 *   state != past                              → show nothing
 *                                                  (no point — reviews are closed)
 *   state = past, not yet reviewed by viewer    → "Leave a review" CTA
 *   state = past, already reviewed (member)     → "you reviewed" line + their rating
 *   state = past, viewer is creator/admin       → full reviews list + ratingAvg/count
 *
 * The api decides whether to send raw comments — this component just renders
 * what arrives. If `isPrivileged=false`, comments will be `null` and the
 * component renders the rating only.
 *
 * Loads on mount + on every `event.changed` realtime tick (so a fresh review
 * by another member, or an admin flipping state, refreshes the panel without
 * a full page reload).
 */

import { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { Star } from 'lucide-react';

import { api, ApiError } from '@/lib/api-client';
import { useRealtime } from '@/lib/use-realtime';
import type {
  EventDto,
  EventReviewsListResponseDto,
  EventReviewWithReviewerDto,
} from '@/lib/api-types';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import { RatingBadge } from './rating-badge';

interface Props {
  event: EventDto;
}

export function EventReviewsPanel({ event }: Props) {
  const [list, setList] = useState<EventReviewsListResponseDto | null>(null);
  const [error, setError] = useState<string | null>(null);

  const fetchList = useCallback(async () => {
    if (event.state !== 'past') {
      setList(null);
      return;
    }
    try {
      const r = await api<EventReviewsListResponseDto>(`/events/${event.id}/reviews`);
      setList(r);
      setError(null);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Failed to load reviews.');
    }
  }, [event.id, event.state]);

  useEffect(() => {
    void fetchList();
  }, [fetchList]);

  // A new review by another member won't trigger event.changed (the api
  // doesn't broadcast that yet — review.submitted is just an audit log
  // entry). For Phase 7·C this means the viewer sees fresh reviews on
  // navigation; live updates land in Phase 8 alongside the broader
  // realtime cleanup. We still re-fetch on event.changed because the
  // `state` flip from published → past needs to refresh us instantly.
  useRealtime({
    eventId: event.id,
    onEventChanged: () => void fetchList(),
  });

  if (event.state !== 'past') {
    return null;
  }

  if (error) {
    return (
      <Card>
        <CardContent className="pt-6">
          <p className="font-sans text-sm text-danger">{error}</p>
        </CardContent>
      </Card>
    );
  }

  if (!list) {
    return (
      <Card>
        <CardHeader>
          <CardTitle className="text-2xl">Reviews</CardTitle>
        </CardHeader>
        <CardContent>
          <Skeleton className="h-20" />
        </CardContent>
      </Card>
    );
  }

  const myReview = !list.isPrivileged ? list.reviews[0] : null;
  const allReviews = list.isPrivileged ? list.reviews : [];

  // Compute an aggregate from the list (privileged-only) so the admin sees
  // the same number their dashboard does without an extra fetch.
  const aggregate = aggregateOf(allReviews);

  return (
    <Card>
      <CardHeader>
        <div className="flex items-start justify-between gap-4">
          <div>
            <CardTitle className="text-2xl">Reviews</CardTitle>
            <CardDescription>
              {list.isPrivileged
                ? 'Every review your planning members submitted. Public surfaces show the average only.'
                : 'Your private review of this event.'}
            </CardDescription>
          </div>
          {list.isPrivileged && aggregate.count > 0 && (
            <RatingBadge
              size="large"
              avg={aggregate.avg}
              count={aggregate.count}
              className="shrink-0"
            />
          )}
        </div>
      </CardHeader>
      <CardContent>
        {/* Member view: their own review + nothing else */}
        {!list.isPrivileged && (
          <MemberView eventId={event.id} mine={myReview ?? null} />
        )}

        {/* Privileged view: list every review (or invite the first one) */}
        {list.isPrivileged && allReviews.length === 0 && (
          <p className="font-serif text-md text-ink-soft">
            No reviews yet. Planning members will be invited to review on their dashboard.
          </p>
        )}
        {list.isPrivileged && allReviews.length > 0 && (
          <ul className="divide-y divide-rule">
            {allReviews.map((r) => (
              <ReviewRow key={r.id} review={r} />
            ))}
          </ul>
        )}
      </CardContent>
    </Card>
  );
}

function MemberView({
  eventId,
  mine,
}: {
  eventId: string;
  mine: EventReviewWithReviewerDto | null;
}) {
  if (!mine) {
    return (
      <div className="flex flex-col items-start gap-3">
        <p className="font-serif text-md text-ink-soft">
          You haven&apos;t reviewed this event yet. One review per planning member.
        </p>
        <Button asChild>
          <Link href={`/events/${eventId}/review`}>Leave a review</Link>
        </Button>
      </div>
    );
  }
  return (
    <div className="space-y-3">
      <div className="flex items-center gap-2">
        <Star className="h-5 w-5 fill-accent text-accent" strokeWidth={1.5} />
        <span className="font-sans text-md text-ink">
          You gave this event <strong>{mine.rating}/5</strong>.
        </span>
      </div>
      {mine.comment && (
        <blockquote className="border-l-2 border-rule pl-4 font-serif text-md italic text-ink-soft">
          &ldquo;{mine.comment}&rdquo;
        </blockquote>
      )}
      <p className="font-sans text-xs text-ink-muted">
        Reviews are one-shot — your rating is final.
      </p>
    </div>
  );
}

function ReviewRow({ review }: { review: EventReviewWithReviewerDto }) {
  const name = review.reviewer?.name ?? 'A planning member';
  const dateStr = new Date(review.createdAt).toLocaleDateString();
  return (
    <li className="py-4">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2 font-sans text-sm font-medium text-ink">
          <Star className="h-4 w-4 fill-accent text-accent" strokeWidth={1.5} />
          <span>{review.rating}/5</span>
          <span className="text-ink-muted">·</span>
          <span className="text-ink-soft">{name}</span>
        </div>
        <span className="font-sans text-xs text-ink-muted">{dateStr}</span>
      </div>
      {review.comment && (
        <p className="mt-2 font-serif text-md text-ink-soft">{review.comment}</p>
      )}
    </li>
  );
}

function aggregateOf(reviews: EventReviewWithReviewerDto[]): { avg: number; count: number } {
  if (reviews.length === 0) return { avg: 0, count: 0 };
  const sum = reviews.reduce((a, r) => a + r.rating, 0);
  return { avg: sum / reviews.length, count: reviews.length };
}
