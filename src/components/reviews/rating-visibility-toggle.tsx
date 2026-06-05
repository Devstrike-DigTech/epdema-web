'use client';

/**
 * Phase 7·F — toggle for `user_profile.ratingVisible`.
 *
 * Defaults to "Public" (visible) on a fresh account — opt-out, not opt-in.
 * The rating is the creator trust signal, so the friction of "having to opt
 * in" would suppress it for the very users who'd benefit most (newcomers
 * trying to build reputation).
 *
 * Optimistic update: flip the local state first, fire the PATCH, roll back
 * on failure. Toast on success/failure to keep the action perceivable —
 * the toggle is a small UI affordance, easy to miss when the only feedback
 * is the toggle position itself.
 */

import { useState } from 'react';

import { api, ApiError } from '@/lib/api-client';
import { useToast } from '@/components/toast-provider';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';

interface Props {
  initialValue: boolean;
  onChanged?: (next: boolean) => void;
}

export function RatingVisibilityToggle({ initialValue, onChanged }: Props) {
  const { toast } = useToast();
  const [visible, setVisible] = useState(initialValue);
  const [submitting, setSubmitting] = useState(false);

  async function flip(next: boolean) {
    if (submitting || next === visible) return;
    // Optimistic — flip first, roll back on error. Most users will toggle
    // this once and never again; a UI freeze on every click is wasteful.
    setVisible(next);
    setSubmitting(true);
    try {
      await api('/users/me/profile', {
        method: 'PATCH',
        body: { ratingVisible: next },
      });
      onChanged?.(next);
      toast.success(
        next ? 'Your rating is now public.' : 'Your rating is now hidden.',
        next
          ? 'Public share pages will show your average rating + review count.'
          : 'Public share pages will no longer display any rating data.',
      );
    } catch (err) {
      setVisible(!next); // roll back
      const msg = err instanceof ApiError ? err.message : 'Update failed.';
      toast.error("Couldn't update visibility", msg);
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-xl">Public rating</CardTitle>
        <CardDescription>
          Whether public share pages display your average rating + review count.
          Planning members can always see your rating in the events you organize.
        </CardDescription>
      </CardHeader>
      <CardContent>
        <div className="flex flex-wrap items-center gap-3">
          <Button
            variant={visible ? 'primary' : 'secondary'}
            onClick={() => flip(true)}
            disabled={submitting}
            aria-pressed={visible}
          >
            Public
          </Button>
          <Button
            variant={!visible ? 'primary' : 'secondary'}
            onClick={() => flip(false)}
            disabled={submitting}
            aria-pressed={!visible}
          >
            Hidden
          </Button>
          <span className="font-sans text-sm text-ink-muted">
            Currently: <strong>{visible ? 'public' : 'hidden'}</strong>
          </span>
        </div>
      </CardContent>
    </Card>
  );
}
