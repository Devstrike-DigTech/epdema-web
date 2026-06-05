'use client';

import { useEffect, useRef, useState } from 'react';
import { useParams, useRouter, useSearchParams } from 'next/navigation';
import Link from 'next/link';
import { motion } from 'framer-motion';
import { CheckCircle2, XCircle, Loader2 } from 'lucide-react';

import { api, ApiError } from '@/lib/api-client';
import type { PaymentDto, EventDto } from '@/lib/api-types';
import { formatNaira } from '@/lib/format';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Eyebrow } from '@/components/brand';

const POLL_INTERVAL_MS = 1500;
const POLL_TIMEOUT_MS = 45_000;

type ViewState =
  | { kind: 'polling' }
  | { kind: 'success'; payment: PaymentDto }
  | { kind: 'failed'; reason: string }
  | { kind: 'timeout' }
  | { kind: 'error'; message: string };

export default function PaymentReturnPage() {
  const params = useParams<{ id: string }>();
  const search = useSearchParams();
  const router = useRouter();
  const reference = search.get('reference') ?? search.get('trxref');

  const [view, setView] = useState<ViewState>({ kind: 'polling' });
  const startedAt = useRef(Date.now());

  useEffect(() => {
    if (!params.id) return;
    let cancelled = false;

    async function tick() {
      try {
        // If Paystack gave us a reference, do a server-side reconcile against
        // Paystack's verify endpoint — beats waiting for the webhook in dev.
        // The endpoint also returns the latest DB status.
        const payment = reference
          ? await api<PaymentDto>(
              `/payments/by-reference/${encodeURIComponent(reference)}?reconcile=true`,
            )
          : null;

        if (cancelled) return;

        if (payment?.status === 'success') {
          setView({ kind: 'success', payment });
          setTimeout(() => router.push(`/events/${params.id}`), 900);
          return;
        }
        if (payment?.status === 'failed' || payment?.status === 'reversed') {
          setView({
            kind: 'failed',
            reason:
              payment.failureReason ??
              'Payment did not complete. The event was returned to draft so you can retry.',
          });
          return;
        }

        // No reference, or still pending — fall back to polling event state.
        // Webhook may flip the event to provisioned before reconcile catches up.
        const event = await api<EventDto>(`/events/${params.id}`);
        if (cancelled) return;
        if (
          event.state === 'provisioned' ||
          event.state === 'planning' ||
          event.state === 'locked' ||
          event.state === 'published'
        ) {
          setView({ kind: 'success', payment: {} as PaymentDto });
          setTimeout(() => router.push(`/events/${params.id}`), 900);
          return;
        }
        if (event.state === 'draft') {
          setView({
            kind: 'failed',
            reason: 'Payment did not complete. The event was returned to draft so you can retry.',
          });
          return;
        }

        if (Date.now() - startedAt.current > POLL_TIMEOUT_MS) {
          setView({ kind: 'timeout' });
          return;
        }
        setTimeout(tick, POLL_INTERVAL_MS);
      } catch (err) {
        if (cancelled) return;
        setView({
          kind: 'error',
          message: err instanceof ApiError ? err.message : 'Could not check payment status.',
        });
      }
    }

    void tick();
    return () => {
      cancelled = true;
    };
  }, [params.id, reference, router]);

  return (
    <div className="mx-auto max-w-xl py-12">
      <motion.div
        initial={{ opacity: 0, y: 8 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.32, ease: [0.2, 0, 0, 1] }}
      >
        {view.kind === 'polling' && <PollingView />}
        {view.kind === 'success' && <SuccessView />}
        {view.kind === 'failed' && <FailedView reason={view.reason} eventId={params.id} />}
        {view.kind === 'timeout' && <TimeoutView eventId={params.id} />}
        {view.kind === 'error' && <ErrorView message={view.message} eventId={params.id} />}
      </motion.div>
    </div>
  );
}

function PollingView() {
  return (
    <Card>
      <div className="text-center">
        <Loader2 className="mx-auto h-10 w-10 animate-spin text-accent" />
        <Eyebrow>Confirming with Paystack</Eyebrow>
        <h1 className="mt-2 font-sans text-2xl font-bold tracking-tight">Hang tight…</h1>
        <p className="mt-3 font-serif text-md text-ink-soft">
          We're confirming your payment and provisioning your event. This usually takes a
          few seconds.
        </p>
      </div>
    </Card>
  );
}

function SuccessView() {
  return (
    <Card>
      <div className="text-center">
        <CheckCircle2 className="mx-auto h-12 w-12 text-success" />
        <Eyebrow>Payment confirmed</Eyebrow>
        <h1 className="mt-2 font-sans text-2xl font-bold tracking-tight">You're in.</h1>
        <p className="mt-3 font-serif text-md text-ink-soft">
          Your event is provisioned. Opening it now…
        </p>
      </div>
    </Card>
  );
}

function FailedView({ reason, eventId }: { reason: string; eventId: string }) {
  return (
    <Card>
      <div className="text-center">
        <XCircle className="mx-auto h-12 w-12 text-danger" />
        <Eyebrow>Payment didn't go through</Eyebrow>
        <h1 className="mt-2 font-sans text-2xl font-bold tracking-tight">Try again?</h1>
        <p className="mt-3 font-serif text-md text-ink-soft">{reason}</p>
      </div>
      <div className="mt-6 flex justify-center gap-3">
        <Button asChild variant="secondary">
          <Link href={`/events/${eventId}`}>Back to event</Link>
        </Button>
        <Button asChild>
          <Link href="/events/new">Try again</Link>
        </Button>
      </div>
    </Card>
  );
}

function TimeoutView({ eventId }: { eventId: string }) {
  return (
    <Card>
      <div className="text-center">
        <Eyebrow>Still confirming</Eyebrow>
        <h1 className="mt-2 font-sans text-2xl font-bold tracking-tight">Taking longer than usual</h1>
        <p className="mt-3 font-serif text-md text-ink-soft">
          Your payment may still be processing on Paystack's side. Refresh in a moment,
          or open the event to check its status.
        </p>
      </div>
      <div className="mt-6 flex justify-center gap-3">
        <Button asChild variant="secondary">
          <Link href={`/events/${eventId}`}>Open event</Link>
        </Button>
        <Button onClick={() => window.location.reload()}>Refresh</Button>
      </div>
    </Card>
  );
}

function ErrorView({ message, eventId }: { message: string; eventId: string }) {
  return (
    <Card>
      <div className="text-center">
        <XCircle className="mx-auto h-12 w-12 text-danger" />
        <Eyebrow>Something went wrong</Eyebrow>
        <h1 className="mt-2 font-sans text-2xl font-bold tracking-tight">We hit an error</h1>
        <p className="mt-3 font-serif text-md text-ink-soft">{message}</p>
      </div>
      <div className="mt-6 flex justify-center gap-3">
        <Button asChild variant="secondary">
          <Link href={`/events/${eventId}`}>Back to event</Link>
        </Button>
        <Button onClick={() => window.location.reload()}>Retry</Button>
      </div>
    </Card>
  );
}
