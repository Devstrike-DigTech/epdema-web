'use client';

import { Suspense, useState } from 'react';
import { useSearchParams } from 'next/navigation';
import Link from 'next/link';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';

import { authClient } from '@/lib/auth-client';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { FormError, FormErrorBanner } from '@/components/ui/form-error';
import { Eyebrow } from '@/components/brand';

const Schema = z.object({
  email: z.string().email('Please enter a valid email'),
});
type Input = z.infer<typeof Schema>;

export default function ForgotPasswordPage() {
  return (
    <Suspense fallback={<Skeleton />}>
      <ForgotForm />
    </Suspense>
  );
}

function ForgotForm() {
  const params = useSearchParams();
  const prefill = params.get('email') ?? '';
  const [submitted, setSubmitted] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const {
    register,
    handleSubmit,
    getValues,
    formState: { errors, isSubmitting },
  } = useForm<Input>({
    resolver: zodResolver(Schema),
    defaultValues: { email: prefill },
  });

  async function onSubmit(values: Input) {
    setError(null);
    const { error: err } = await authClient.requestPasswordReset({
      email: values.email,
      redirectTo: `${window.location.origin}/reset-password`,
    });
    if (err) {
      // Better Auth deliberately doesn't disclose whether an email is
      // registered (account enumeration mitigation). We mirror that — the
      // user sees the same success screen whether or not the email exists.
      // A real error here would be a network problem.
      if (err.message?.toLowerCase().includes('network')) {
        setError(err.message);
        return;
      }
    }
    setSubmitted(true);
  }

  if (submitted) {
    return (
      <Card className="w-full">
        <CardHeader>
          <Eyebrow>Password reset</Eyebrow>
          <CardTitle>Check your email</CardTitle>
          <CardDescription>
            If an account exists for{' '}
            <strong className="text-ink">{getValues().email}</strong>, we just
            sent it a link to reset the password. The link expires in 1 hour.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <p className="font-sans text-sm text-ink-muted">
            Didn&apos;t get it? Check spam, or{' '}
            <button
              type="button"
              className="link font-medium"
              onClick={() => setSubmitted(false)}
            >
              try a different email
            </button>
            .
          </p>
        </CardContent>
        <p className="mt-8 text-center font-sans text-sm text-ink-soft">
          <Link href="/sign-in" className="link font-medium">
            Back to sign in
          </Link>
        </p>
      </Card>
    );
  }

  return (
    <Card className="w-full">
      <CardHeader>
        <Eyebrow>Password reset</Eyebrow>
        <CardTitle>Forgot your password?</CardTitle>
        <CardDescription>
          Enter the email you used to sign up — we&apos;ll send you a link to
          choose a new password.
        </CardDescription>
      </CardHeader>
      <CardContent>
        <FormErrorBanner>{error}</FormErrorBanner>
        <form onSubmit={handleSubmit(onSubmit)} className="space-y-5" noValidate>
          <div>
            <Label htmlFor="email">Email</Label>
            <Input
              id="email"
              type="email"
              autoComplete="email"
              autoFocus
              invalid={!!errors.email}
              {...register('email')}
            />
            <FormError>{errors.email?.message}</FormError>
          </div>
          <Button type="submit" fullWidth loading={isSubmitting}>
            Send reset link
          </Button>
        </form>
      </CardContent>
      <p className="mt-8 text-center font-sans text-sm text-ink-soft">
        Remembered it?{' '}
        <Link href="/sign-in" className="link font-medium">
          Sign in
        </Link>
      </p>
    </Card>
  );
}

function Skeleton() {
  return (
    <Card className="w-full">
      <CardHeader>
        <Eyebrow>Password reset</Eyebrow>
        <CardTitle>Loading…</CardTitle>
      </CardHeader>
    </Card>
  );
}
