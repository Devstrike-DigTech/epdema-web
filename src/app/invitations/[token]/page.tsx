'use client';

import { useEffect, useState } from 'react';
import { useParams, useRouter } from 'next/navigation';
import Link from 'next/link';
import { motion } from 'framer-motion';
import { Calendar, CheckCircle2, Mail, XCircle } from 'lucide-react';

import { api, ApiError } from '@/lib/api-client';
import { useSession } from '@/lib/auth-client';
import type { PublicInvitationDto } from '@/lib/api-types';
import { formatDate, titleCase } from '@/lib/format';
import { Brand, Eyebrow } from '@/components/brand';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';

type ViewState =
  | { kind: 'loading' }
  | { kind: 'ready'; inv: PublicInvitationDto }
  | { kind: 'accepting'; inv: PublicInvitationDto }
  | { kind: 'success'; eventId: string }
  | { kind: 'error'; message: string };

export default function InvitationPage() {
  const params = useParams<{ token: string }>();
  const router = useRouter();
  const { data: session, isPending } = useSession();
  const [view, setView] = useState<ViewState>({ kind: 'loading' });

  // Load the invitation (public peek; no auth required).
  useEffect(() => {
    if (!params.token) return;
    void (async () => {
      try {
        const inv = await api<PublicInvitationDto>(`/invitations/${params.token}`);
        setView({ kind: 'ready', inv });
      } catch (err) {
        setView({
          kind: 'error',
          message: err instanceof ApiError ? err.message : 'Failed to load invitation',
        });
      }
    })();
  }, [params.token]);

  async function accept() {
    if (view.kind !== 'ready') return;
    const currentInv = view.inv;
    setView({ kind: 'accepting', inv: currentInv });
    try {
      const result = await api<{ eventId: string }>(
        `/invitations/${params.token}/accept`,
        { method: 'POST', body: {} },
      );
      setView({ kind: 'success', eventId: result.eventId });
      setTimeout(() => router.push(`/events/${result.eventId}`), 900);
    } catch (err) {
      setView({
        kind: 'error',
        message: err instanceof ApiError ? err.message : 'Could not accept the invitation.',
      });
    }
  }

  return (
    <div className="min-h-screen bg-bg-soft">
      <header className="border-b border-rule bg-bg">
        <div className="container-page flex h-16 items-center">
          <Brand />
        </div>
      </header>

      <main className="container-narrow flex min-h-[calc(100vh-4rem)] items-start justify-center py-16">
        <motion.div
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.28, ease: [0.2, 0, 0, 1] }}
          className="w-full"
        >
          {view.kind === 'loading' && (
            <Card>
              <Skeleton className="mb-3 h-4 w-32" />
              <Skeleton className="mb-4 h-8 w-2/3" />
              <Skeleton className="h-20" />
            </Card>
          )}

          {view.kind === 'error' && <ErrorCard message={view.message} />}

          {view.kind === 'success' && (
            <Card>
              <div className="text-center">
                <CheckCircle2 className="mx-auto h-12 w-12 text-success" />
                <Eyebrow>You're in</Eyebrow>
                <h1 className="mt-2 font-sans text-2xl font-bold tracking-tight">Welcome to the room.</h1>
                <p className="mt-3 font-serif text-md text-ink-soft">Opening the event now…</p>
              </div>
            </Card>
          )}

          {(view.kind === 'ready' || view.kind === 'accepting') && (
            <ReadyCard
              inv={view.inv}
              session={session}
              isSessionPending={isPending}
              accepting={view.kind === 'accepting'}
              onAccept={accept}
              token={params.token}
            />
          )}
        </motion.div>
      </main>
    </div>
  );
}

interface ReadyCardProps {
  inv: PublicInvitationDto;
  session: ReturnType<typeof useSession>['data'];
  isSessionPending: boolean;
  accepting: boolean;
  onAccept: () => void;
  token: string;
}

function ReadyCard({ inv, session, isSessionPending, accepting, onAccept, token }: ReadyCardProps) {
  const expired = inv.status === 'expired' || new Date(inv.expiresAt).getTime() < Date.now();
  const usable = inv.status === 'pending' && !expired;

  if (!usable) {
    return (
      <ErrorCard
        message={
          inv.status === 'accepted'
            ? 'This invitation has already been accepted. Sign in to access the event.'
            : inv.status === 'revoked'
              ? 'This invitation was revoked by the event admin.'
              : 'This invitation has expired. Ask the inviter for a fresh link.'
        }
      />
    );
  }

  const signedIn = !isSessionPending && !!session;
  const signedInEmail = session?.user.email?.toLowerCase() ?? null;
  const inviteEmail = inv.email.toLowerCase();
  const emailMatches = signedIn && signedInEmail === inviteEmail;

  return (
    <Card>
      <Eyebrow>{titleCase(inv.event.eventType)} · planning invitation</Eyebrow>
      <h1 className="mt-2 font-sans text-3xl font-bold tracking-tight">
        You're invited to plan
      </h1>
      <p className="mt-2 font-serif text-xl text-ink">"{inv.event.title}"</p>

      <div className="mt-6 space-y-2 font-sans text-sm text-ink-soft">
        <p className="inline-flex items-center gap-2">
          <Mail className="h-4 w-4 text-ink-muted" />
          Invited as <strong className="text-ink">{titleCase(inv.role)}</strong> by{' '}
          <strong className="text-ink">{inv.inviter.name || inv.inviter.email}</strong>
        </p>
        {inv.event.scheduledDate && (
          <p className="inline-flex items-center gap-2">
            <Calendar className="h-4 w-4 text-ink-muted" />
            Provisional date: {formatDate(inv.event.scheduledDate)}
          </p>
        )}
      </div>

      <div className="mt-6 rounded-md border border-rule bg-bg-soft p-4 font-sans text-sm text-ink-soft">
        This invitation was sent to <strong className="text-ink">{inv.email}</strong>.
      </div>

      <div className="mt-8 border-t border-rule pt-6">
        {isSessionPending ? (
          <Skeleton className="h-10" />
        ) : !signedIn ? (
          <div className="space-y-3">
            <p className="font-serif text-md text-ink-soft">
              Sign in or create an account with <strong className="text-ink">{inv.email}</strong> to accept.
            </p>
            <div className="flex flex-wrap gap-3">
              <Button asChild size="lg">
                <Link href={`/sign-up?email=${encodeURIComponent(inv.email)}&redirect=/invitations/${token}`}>
                  Create account
                </Link>
              </Button>
              <Button asChild size="lg" variant="secondary">
                <Link href={`/sign-in?email=${encodeURIComponent(inv.email)}&redirect=/invitations/${token}`}>
                  I already have one
                </Link>
              </Button>
            </div>
          </div>
        ) : !emailMatches ? (
          <div className="space-y-3">
            <p className="font-sans text-sm text-warning-ink">
              You're signed in as <strong>{session?.user.email}</strong>, but this invitation
              is for <strong>{inv.email}</strong>. Sign out and sign back in with the invited address to accept.
            </p>
            <Button asChild variant="secondary">
              <Link href="/sign-in">Switch account</Link>
            </Button>
          </div>
        ) : (
          <div className="flex justify-end">
            <Button size="lg" onClick={onAccept} loading={accepting}>
              Accept invitation
            </Button>
          </div>
        )}
      </div>
    </Card>
  );
}

function ErrorCard({ message }: { message: string }) {
  return (
    <Card>
      <div className="text-center">
        <XCircle className="mx-auto h-12 w-12 text-danger" />
        <Eyebrow>Invitation unavailable</Eyebrow>
        <h1 className="mt-2 font-sans text-2xl font-bold tracking-tight">Can't open this invitation</h1>
        <p className="mt-3 font-serif text-md text-ink-soft">{message}</p>
      </div>
      <div className="mt-6 flex justify-center">
        <Button asChild variant="secondary">
          <Link href="/">Back to home</Link>
        </Button>
      </div>
    </Card>
  );
}
