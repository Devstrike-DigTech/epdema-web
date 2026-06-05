'use client';

import { Suspense, useState } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import Link from 'next/link';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';

import { signIn } from '@/lib/auth-client';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { FormError, FormErrorBanner } from '@/components/ui/form-error';
import { Eyebrow } from '@/components/brand';
import { safeRedirectPath } from '@/lib/safe-redirect';
import { SocialSignInButtons } from '@/components/auth/social-sign-in-buttons';

const SignInSchema = z.object({
  email: z.string().email('Please enter a valid email'),
  password: z.string().min(1, 'Please enter your password'),
});
type SignInInput = z.infer<typeof SignInSchema>;

export default function SignInPage() {
  return (
    <Suspense fallback={<SignInSkeleton />}>
      <SignInForm />
    </Suspense>
  );
}

function SignInForm() {
  const router = useRouter();
  const params = useSearchParams();
  const prefillEmail = params.get('email') ?? '';
  const redirectTo = safeRedirectPath(params.get('redirect'), '/dashboard');
  const fromInvitation = redirectTo.startsWith('/invitations/');

  const [submitError, setSubmitError] = useState<string | null>(null);

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<SignInInput>({
    resolver: zodResolver(SignInSchema),
    defaultValues: { email: prefillEmail, password: '' },
  });

  async function onSubmit(values: SignInInput) {
    setSubmitError(null);
    const { error } = await signIn.email({
      email: values.email,
      password: values.password,
      callbackURL: redirectTo,
    });

    if (error) {
      setSubmitError(error.message ?? 'Sign-in failed. Check your email and password.');
      return;
    }
    router.push(redirectTo);
  }

  return (
    <Card className="w-full">
      <CardHeader>
        <Eyebrow>{fromInvitation ? 'Accept your invitation' : 'Welcome back'}</Eyebrow>
        <CardTitle>Sign in</CardTitle>
        <CardDescription>
          {fromInvitation
            ? `Sign in with ${prefillEmail || 'your account'} to accept the invitation.`
            : 'Pick up where you left off.'}
        </CardDescription>
      </CardHeader>

      <CardContent>
        <SocialSignInButtons callbackURL={redirectTo} />

        <FormErrorBanner>{submitError}</FormErrorBanner>

        <form onSubmit={handleSubmit(onSubmit)} className="space-y-5" noValidate>
          <div>
            <Label htmlFor="email">Email</Label>
            <Input
              id="email"
              type="email"
              autoComplete="email"
              autoFocus={!prefillEmail}
              invalid={!!errors.email}
              {...register('email')}
            />
            <FormError>{errors.email?.message}</FormError>
          </div>

          <div>
            <div className="flex items-baseline justify-between">
              <Label htmlFor="password">Password</Label>
              <Link
                href="/forgot-password"
                className="link font-sans text-xs"
                tabIndex={-1}
              >
                Forgot password?
              </Link>
            </div>
            <Input
              id="password"
              type="password"
              autoComplete="current-password"
              autoFocus={!!prefillEmail}
              invalid={!!errors.password}
              {...register('password')}
            />
            <FormError>{errors.password?.message}</FormError>
          </div>

          <Button type="submit" fullWidth loading={isSubmitting}>
            {fromInvitation ? 'Sign in & continue' : 'Sign in'}
          </Button>
        </form>
      </CardContent>

      <p className="mt-8 text-center font-sans text-sm text-ink-soft">
        New here?{' '}
        <Link
          href={`/sign-up${params.toString() ? `?${params.toString()}` : ''}`}
          className="link font-medium"
        >
          Create an account
        </Link>
      </p>
    </Card>
  );
}

function SignInSkeleton() {
  return (
    <Card className="w-full">
      <CardHeader>
        <Eyebrow>Welcome back</Eyebrow>
        <CardTitle>Loading…</CardTitle>
      </CardHeader>
    </Card>
  );
}
