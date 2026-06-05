import * as React from 'react';
import { ShieldX, Lock, SearchX, ServerCrash, AlertTriangle, type LucideIcon } from 'lucide-react';

import { ApiError } from '@/lib/api-client';
import { cn } from '@/lib/cn';

type Tone = 'danger' | 'warning';

interface ErrorContent {
  Icon: LucideIcon;
  title: string;
  detail: string;
  tone: Tone;
}

/**
 * Turn whatever we caught into something human. ApiError carries an RFC-7807
 * problem body (`title`/`detail`/`status`), so we lead with the server's
 * `detail` and pick an icon/title from the status code. Non-ApiErrors fall
 * back to the caller-supplied message.
 */
function describe(error: unknown, fallback: string): ErrorContent {
  if (error instanceof ApiError) {
    const detail = error.body?.detail?.trim();
    switch (error.status) {
      case 401:
        return {
          Icon: Lock,
          title: 'Sign in to continue',
          detail: detail || 'Your session may have expired. Sign in again to view this.',
          tone: 'warning',
        };
      case 403:
        return {
          Icon: ShieldX,
          title: "You don't have access",
          detail: detail || 'You don’t have permission to view this.',
          tone: 'warning',
        };
      case 404:
        return {
          Icon: SearchX,
          title: 'Not found',
          detail: detail || 'This page or resource doesn’t exist — it may have been removed.',
          tone: 'warning',
        };
      default:
        if (error.status >= 500) {
          return {
            Icon: ServerCrash,
            title: 'Something went wrong',
            detail: detail || 'The server hit an error. Give it a moment and try again.',
            tone: 'danger',
          };
        }
        return {
          Icon: AlertTriangle,
          title: error.body?.title || 'Something went wrong',
          detail: detail || error.message,
          tone: 'danger',
        };
    }
  }
  return { Icon: AlertTriangle, title: 'Something went wrong', detail: fallback, tone: 'danger' };
}

const TONE: Record<Tone, { badge: string; icon: string }> = {
  danger: { badge: 'bg-danger/10', icon: 'text-danger' },
  warning: { badge: 'bg-warning/15', icon: 'text-warning-ink' },
};

interface ErrorStateProps {
  /** The caught error. ApiError gets rich, status-aware treatment. */
  error: unknown;
  /** Message used when `error` isn't an ApiError. */
  fallback?: string;
  /** Action buttons/links rendered below the message (e.g. "Back to event"). */
  action?: React.ReactNode;
  className?: string;
}

/**
 * Full-width, centered error panel with an explanatory icon. Use in a page's
 * error branch instead of a bare message tile.
 */
export function ErrorState({ error, fallback = 'Something went wrong.', action, className }: ErrorStateProps) {
  const { Icon, title, detail, tone } = describe(error, fallback);
  const t = TONE[tone];

  return (
    <div
      role="alert"
      className={cn(
        'flex flex-col items-center rounded-md border border-rule bg-bg-soft px-6 py-14 text-center',
        className,
      )}
    >
      <div className={cn('flex h-16 w-16 items-center justify-center rounded-full', t.badge)}>
        <Icon className={cn('h-8 w-8', t.icon)} aria-hidden strokeWidth={1.75} />
      </div>
      <h2 className="mt-6 font-sans text-2xl font-bold tracking-tight text-ink">{title}</h2>
      <p className="mt-2 max-w-md font-serif text-md text-ink-soft">{detail}</p>
      {action && <div className="mt-7 flex flex-wrap items-center justify-center gap-3">{action}</div>}
    </div>
  );
}
