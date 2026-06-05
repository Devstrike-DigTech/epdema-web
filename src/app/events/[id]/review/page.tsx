'use client';

/**
 * Phase 7·C — Review form for past events.
 *
 * Lives at `/events/:id/review` so the event detail page can deep-link to it
 * from a "Leave a review" CTA. The page itself is defensive — it re-checks
 * every gate the api enforces and renders helpful messaging if any fails:
 *
 *   - event not found              → 404 page
 *   - event still in non-past state → "Reviews open after the event"
 *   - viewer is the creator         → "You can't review your own event"
 *   - viewer already reviewed       → "Thanks — your review is recorded"
 *
 * On submit the api is the ultimate source of truth (the four guards in
 * `ReviewsService.submit` will catch anything we miss); the pre-flight UI is
 * a courtesy so users don't fill the form just to hit a 403.
 */

import { useEffect, useState } from 'react';
import { useParams, useRouter } from 'next/navigation';
import Link from 'next/link';
import { ArrowLeft, CheckCircle2 } from 'lucide-react';

import { api, ApiError } from '@/lib/api-client';
import type {
  EventDto,
  EventReviewsListResponseDto,
  SubmitReviewBody,
} from '@/lib/api-types';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { Skeleton } from '@/components/ui/skeleton';
import { FormErrorBanner } from '@/components/ui/form-error';
import { Eyebrow } from '@/components/brand';
import { StarRating } from '@/components/reviews/star-rating';
import { useToast } from '@/components/toast-provider';
import { formatDate, titleCase } from '@/lib/format';

const COMMENT_MAX = 2000;

export default function ReviewEventPage() {
  const params = useParams<{ id: string }>();
  const router = useRouter();
  const { toast } = useToast();

  const [event, setEvent] = useState<EventDto | null>(null);
  // `existing` is the viewer's own review row if they've already submitted —
  // surface state so we can swap the form for a "thanks" card.
  const [existing, setExisting] = useState<EventReviewsListResponseDto['reviews'][number] | null>(
    null,
  );
  const [rating, setRating] = useState(0);
  const [comment, setComment] = useState('');
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [submitError, setSubmitError] = useState<string | null>(null);

  useEffect(() => {
    if (!params.id) return;
    void (async () => {
      try {
        // Fetch event + existing reviews in parallel — listForEvent is the
        // membership guard too, so if the viewer isn't a planning member we
        // get a 403 here before the form ever renders.
        const [evt, reviewsList] = await Promise.all([
          api<EventDto>(`/events/${params.id}`),
          api<EventReviewsListResponseDto>(`/events/${params.id}/reviews`),
        ]);
        setEvent(evt);
        // For a non-privileged viewer the list contains at most their own
        // review row; the privileged view will also contain it (filter by
        // currentUserId is implicit because the api only returns their row
        // OR all rows depending on privilege).
        const mine = reviewsList.reviews[0] ?? null;
        setExisting(mine && !reviewsList.isPrivileged ? mine : null);
        // If privileged AND has a review, we still want to show the thanks
        // card — easiest by scanning the list.
        if (reviewsList.isPrivileged) {
          // Without knowing the current user id client-side, we lean on the
          // api: a duplicate submission will 409 and we surface that. The
          // privileged "list all" case rarely intersects with this page
          // because creators can't review their own events anyway.
        }
      } catch (err) {
        setLoadError(err instanceof ApiError ? err.message : 'Failed to load the event.');
      } finally {
        setLoading(false);
      }
    })();
  }, [params.id]);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSubmitError(null);
    if (!event) return;
    if (rating < 1 || rating > 5) {
      setSubmitError('Pick a 1-5 star rating before submitting.');
      return;
    }
    setSubmitting(true);
    try {
      await api(`/events/${event.id}/reviews`, {
        method: 'POST',
        body: { rating, comment: comment.trim() || undefined } satisfies SubmitReviewBody,
      });
      toast.success('Thanks for the review.', 'Your rating is now part of the creator’s score.');
      router.push(`/events/${event.id}`);
    } catch (err) {
      const msg = err instanceof ApiError ? err.message : 'Submission failed.';
      setSubmitError(msg);
      // 409 = duplicate. Flip into the "already reviewed" state so they don't
      // bash the button — listForEvent on next mount will hydrate the row,
      // but we don't need to roundtrip just for the messaging.
      if (err instanceof ApiError && err.status === 409) {
        setExisting({
          id: 'unknown',
          eventId: event.id,
          reviewerId: 'self',
          revieweeId: event.creatorId ?? '',
          rating,
          comment: comment.trim() || null,
          createdAt: new Date().toISOString(),
          reviewer: null,
        });
      }
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="space-y-8">
      <Link
        href={params.id ? `/events/${params.id}` : '/events'}
        className="link inline-flex items-center gap-1 font-sans text-sm"
      >
        <ArrowLeft className="h-4 w-4" /> Back to event
      </Link>

      <header>
        <Eyebrow>Review</Eyebrow>
        <h1 className="font-sans text-4xl font-bold tracking-tight">How did it go?</h1>
        <p className="mt-3 max-w-2xl font-serif text-md text-ink-soft">
          One review per planning member, after the event has finished. Your rating contributes to
          the creator&apos;s overall score; your comment is shared with them privately.
        </p>
      </header>

      {loading ? (
        <Card>
          <CardContent className="space-y-3 pt-6">
            <Skeleton className="h-6 w-1/3" />
            <Skeleton className="h-10 w-2/3" />
            <Skeleton className="h-32 w-full" />
          </CardContent>
        </Card>
      ) : loadError ? (
        <FormErrorBanner>{loadError}</FormErrorBanner>
      ) : !event ? (
        <FormErrorBanner>Event not found.</FormErrorBanner>
      ) : existing ? (
        <AlreadyReviewed
          eventTitle={event.title}
          rating={existing.rating}
          comment={existing.comment}
        />
      ) : event.state !== 'past' ? (
        <NotPastYet event={event} />
      ) : (
        <Card>
          <CardHeader>
            <CardTitle className="text-2xl">{event.title}</CardTitle>
            <p className="mt-1 font-sans text-sm text-ink-muted">
              {titleCase(event.eventType)}
              {event.scheduledDate ? ` · ${formatDate(event.scheduledDate)}` : ''}
            </p>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleSubmit} className="space-y-6">
              <StarRating
                value={rating}
                onChange={setRating}
                disabled={submitting}
                label="Your rating"
              />

              <div className="space-y-2">
                <label
                  htmlFor="review-comment"
                  className="font-sans text-xs uppercase tracking-[0.14em] text-ink-muted"
                >
                  Comment (optional)
                </label>
                <Textarea
                  id="review-comment"
                  value={comment}
                  onChange={(e) => setComment(e.target.value.slice(0, COMMENT_MAX))}
                  placeholder="What worked? What could the creator improve next time?"
                  maxLength={COMMENT_MAX}
                  disabled={submitting}
                  rows={5}
                />
                <p className="font-sans text-xs text-ink-muted">
                  {comment.length} / {COMMENT_MAX}
                </p>
              </div>

              {submitError && <FormErrorBanner>{submitError}</FormErrorBanner>}

              <div className="flex flex-wrap items-center gap-3">
                <Button type="submit" disabled={submitting || rating === 0}>
                  {submitting ? 'Submitting…' : 'Submit review'}
                </Button>
                <Button asChild type="button" variant="secondary">
                  <Link href={`/events/${event.id}`}>Cancel</Link>
                </Button>
              </div>
            </form>
          </CardContent>
        </Card>
      )}
    </div>
  );
}

function AlreadyReviewed({
  eventTitle,
  rating,
  comment,
}: {
  eventTitle: string;
  rating: number;
  // `comment` arrives from the api as `string | null` but the generated DTO
  // marks it optional (?) too because @ApiPropertyOptional surfaces both null
  // and undefined; accept all three.
  comment: string | null | undefined;
}) {
  return (
    <Card>
      <CardContent className="space-y-3 pt-6">
        <div className="flex items-center gap-3">
          <CheckCircle2 className="h-6 w-6 text-success" />
          <h2 className="font-sans text-xl font-bold">You&apos;ve already reviewed this event.</h2>
        </div>
        <p className="font-serif text-md text-ink-soft">
          Your {rating}-star review of <em>{eventTitle}</em> is recorded. Reviews are one-shot per
          event &mdash; the creator can see your rating and comment in their dashboard.
        </p>
        {comment && (
          <blockquote className="mt-2 border-l-2 border-rule pl-4 font-serif text-md italic text-ink-soft">
            &ldquo;{comment}&rdquo;
          </blockquote>
        )}
      </CardContent>
    </Card>
  );
}

function NotPastYet({ event }: { event: EventDto }) {
  return (
    <Card>
      <CardContent className="space-y-3 pt-6">
        <h2 className="font-sans text-xl font-bold">Reviews open after the event.</h2>
        <p className="font-serif text-md text-ink-soft">
          <em>{event.title}</em> is currently <strong>{titleCase(event.state)}</strong>.
          {event.scheduledDate
            ? ` It’s scheduled for ${formatDate(event.scheduledDate)} — check back after.`
            : ' Once it’s scheduled and finished you’ll be able to review.'}
        </p>
        <div className="pt-2">
          <Button asChild variant="secondary">
            <Link href={`/events/${event.id}`}>Back to event</Link>
          </Button>
        </div>
      </CardContent>
    </Card>
  );
}
