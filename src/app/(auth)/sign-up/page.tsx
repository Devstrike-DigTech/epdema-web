'use client';

import { Suspense, useState } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import Link from 'next/link';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Lock } from 'lucide-react';

import { signUp } from '@/lib/auth-client';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { FormError, FormErrorBanner } from '@/components/ui/form-error';
import { Eyebrow } from '@/components/brand';
import { safeRedirectPath } from '@/lib/safe-redirect';
import { SocialSignInButtons } from '@/components/auth/social-sign-in-buttons';

const SignUpSchema = z.object({
  name: z.string().min(1, 'Please enter your name').max(80),
  email: z.string().email('Please enter a valid email'),
  password: z
    .string()
    .min(10, 'At least 10 characters')
    .max(128, 'At most 128 characters'),
});
type SignUpInput = z.infer<typeof SignUpSchema>;

/**
 * useSearchParams() requires a Suspense boundary in Next.js 15's App Router.
 * Wrap the form in one so the page renders correctly on first paint.
 */
export default function SignUpPage() {
  return (
    <Suspense fallback={<SignUpSkeleton />}>
      <SignUpForm />
    </Suspense>
  );
}

function SignUpForm() {
  const router = useRouter();
  const params = useSearchParams();
  const prefillEmail = params.get('email') ?? '';
  const redirectTo = safeRedirectPath(params.get('redirect'), '/dashboard');
  const fromInvitation = !!prefillEmail && redirectTo.startsWith('/invitations/');

  const [submitError, setSubmitError] = useState<string | null>(null);

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<SignUpInput>({
    resolver: zodResolver(SignUpSchema),
    defaultValues: { name: '', email: prefillEmail, password: '' },
  });

  async function onSubmit(values: SignUpInput) {
    setSubmitError(null);
    const { error } = await signUp.email({
      email: values.email,
      password: values.password,
      name: values.name,
      callbackURL: redirectTo,
    });

    if (error) {
      setSubmitError(error.message ?? 'Sign-up failed. Try again.');
      return;
    }
    // Phase 5.7·C — `requireEmailVerification: true` server-side, so the user
    // is NOT yet signed in. Route them to a "check your email" screen instead
    // of the post-auth destination.
    router.push(
      `/verify-email/sent?email=${encodeURIComponent(values.email)}&redirect=${encodeURIComponent(redirectTo)}`,
    );
  }

  return (
    <Card className="w-full">
      <CardHeader>
        <Eyebrow>{fromInvitation ? 'Accept your invitation' : 'Create your account'}</Eyebrow>
        <CardTitle>{fromInvitation ? 'One quick sign-up' : 'Get started'}</CardTitle>
        <CardDescription>
          {fromInvitation
            ? `Create your account with ${prefillEmail} to accept the invitation.`
            : 'Free for your first event. No card required until you pick a paid tier.'}
        </CardDescription>
      </CardHeader>

      <CardContent>
        <SocialSignInButtons callbackURL={redirectTo} />

        <FormErrorBanner>{submitError}</FormErrorBanner>

        <form onSubmit={handleSubmit(onSubmit)} className="space-y-5" noValidate>
          <div>
            <Label htmlFor="name">Your name</Label>
            <Input
              id="name"
              type="text"
              autoComplete="name"
              autoFocus={fromInvitation}
              invalid={!!errors.name}
              {...register('name')}
            />
            <FormError>{errors.name?.message}</FormError>
          </div>

          <div>
            <Label htmlFor="email">Email</Label>
            <Input
              id="email"
              type="email"
              autoComplete="email"
              invalid={!!errors.email}
              {...register('email')}
            />
            <FormError>{errors.email?.message}</FormError>
            {fromInvitation && (
              <p className="mt-2 inline-flex items-center gap-1.5 font-sans text-sm text-ink-muted">
                <Lock className="h-3 w-3" /> Pre-filled from the invitation. Editing it will require a different invitation.
              </p>
            )}
          </div>

          <div>
            <Label htmlFor="password">Password</Label>
            <Input
              id="password"
              type="password"
              autoComplete="new-password"
              invalid={!!errors.password}
              {...register('password')}
            />
            <FormError>{errors.password?.message}</FormError>
            <p className="mt-2 font-sans text-sm text-ink-muted">
              At least 10 characters. We check against known breached passwords.
            </p>
          </div>

          <Button type="submit" fullWidth loading={isSubmitting}>
            {fromInvitation ? 'Create account & continue' : 'Create account'}
          </Button>
        </form>
      </CardContent>

      <p className="mt-8 text-center font-sans text-sm text-ink-soft">
        Already have an account?{' '}
        <Link
          href={`/sign-in${params.toString() ? `?${params.toString()}` : ''}`}
          className="link font-medium"
        >
          Sign in
        </Link>
      </p>
    </Card>
  );
}

function SignUpSkeleton() {
  return (
    <Card className="w-full">
      <CardHeader>
        <Eyebrow>Create your account</Eyebrow>
        <CardTitle>Loading…</CardTitle>
      </CardHeader>
    </Card>
  );
}
