'use client';

import { Suspense, useState } from 'react';
import { useSearchParams } from 'next/navigation';
import Link from 'next/link';
import { Mail } from 'lucide-react';

import { authClient } from '@/lib/auth-client';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Eyebrow } from '@/components/brand';
import { useToast } from '@/components/toast-provider';

/**
 * Landing screen after sign-up while we wait for the user to verify their
 * email. The Better Auth `sendVerificationEmail` hook fires automatically
 * on sign-up; this page just confirms it happened and lets the user
 * trigger a re-send if needed.
 */
export default function VerifyEmailSentPage() {
  return (
    <Suspense fallback={null}>
      <Sent />
    </Suspense>
  );
}

function Sent() {
  const params = useSearchParams();
  const { toast } = useToast();
  const email = params.get('email') ?? '';
  const callbackURL = params.get('redirect') ?? '/dashboard';
  const [resending, setResending] = useState(false);

  async function resend() {
    if (!email) return;
    setResending(true);
    const { error } = await authClient.sendVerificationEmail({
      email,
      callbackURL,
    });
    setResending(false);
    if (error) {
      toast.error('Could not resend', error.message);
      return;
    }
    toast.success('Verification email sent', `Check ${email}`);
  }

  return (
    <Card className="w-full">
      <CardHeader>
        <Eyebrow>One last step</Eyebrow>
        <CardTitle>Check your email</CardTitle>
        <CardDescription>
          We sent a confirmation link to{' '}
          {email ? <strong className="text-ink">{email}</strong> : 'your inbox'}.
          Click it to finish setting up your EPDEMA account. The link expires
          in 24 hours.
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="flex items-start gap-3 rounded-md border border-rule bg-bg-soft p-4">
          <Mail className="h-5 w-5 flex-shrink-0 text-ink-muted" />
          <div className="text-sm text-ink-muted">
            Can&apos;t find it? Check your spam folder, or have us send it
            again — the new link replaces the previous one.
          </div>
        </div>
        <Button
          type="button"
          variant="secondary"
          fullWidth
          onClick={resend}
          loading={resending}
          disabled={!email}
        >
          Resend verification email
        </Button>
      </CardContent>
      <p className="mt-8 text-center font-sans text-sm text-ink-soft">
        Used the wrong email?{' '}
        <Link href="/sign-up" className="link font-medium">
          Start over
        </Link>
      </p>
    </Card>
  );
}
