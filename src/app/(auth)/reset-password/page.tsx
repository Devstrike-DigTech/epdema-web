'use client';

import { Suspense, useState } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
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

const Schema = z
  .object({
    password: z.string().min(10, 'At least 10 characters').max(128),
    confirm: z.string(),
  })
  .refine((v) => v.password === v.confirm, {
    path: ['confirm'],
    message: 'Passwords do not match',
  });
type Input = z.infer<typeof Schema>;

/**
 * Better Auth's reset-password email opens this page with the token attached:
 *   https://<web>/reset-password?token=<…>
 * The user types a new password and we POST it via `authClient.resetPassword`.
 */
export default function ResetPasswordPage() {
  return (
    <Suspense fallback={<Skeleton />}>
      <ResetForm />
    </Suspense>
  );
}

function ResetForm() {
  const router = useRouter();
  const params = useSearchParams();
  const token = params.get('token');
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState(false);

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<Input>({
    resolver: zodResolver(Schema),
    defaultValues: { password: '', confirm: '' },
  });

  if (!token) {
    return (
      <Card className="w-full">
        <CardHeader>
          <Eyebrow>Password reset</Eyebrow>
          <CardTitle>Missing reset token</CardTitle>
          <CardDescription>
            This page expects a reset token in the URL. Open the most recent
            password-reset email and click the link again, or request a new
            one.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <Link href="/forgot-password" className="link font-medium">
            Send a new reset link
          </Link>
        </CardContent>
      </Card>
    );
  }

  async function onSubmit(values: Input) {
    setError(null);
    const { error: err } = await authClient.resetPassword({
      newPassword: values.password,
      token: token!,
    });
    if (err) {
      setError(err.message ?? 'Could not reset password. Try requesting a new link.');
      return;
    }
    setSuccess(true);
    setTimeout(() => router.push('/sign-in'), 1200);
  }

  if (success) {
    return (
      <Card className="w-full">
        <CardHeader>
          <Eyebrow>Password reset</Eyebrow>
          <CardTitle>All set</CardTitle>
          <CardDescription>
            Your password is updated. Redirecting you to sign in…
          </CardDescription>
        </CardHeader>
      </Card>
    );
  }

  return (
    <Card className="w-full">
      <CardHeader>
        <Eyebrow>Password reset</Eyebrow>
        <CardTitle>Choose a new password</CardTitle>
        <CardDescription>At least 10 characters.</CardDescription>
      </CardHeader>
      <CardContent>
        <FormErrorBanner>{error}</FormErrorBanner>
        <form onSubmit={handleSubmit(onSubmit)} className="space-y-5" noValidate>
          <div>
            <Label htmlFor="password">New password</Label>
            <Input
              id="password"
              type="password"
              autoComplete="new-password"
              autoFocus
              invalid={!!errors.password}
              {...register('password')}
            />
            <FormError>{errors.password?.message}</FormError>
          </div>
          <div>
            <Label htmlFor="confirm">Confirm new password</Label>
            <Input
              id="confirm"
              type="password"
              autoComplete="new-password"
              invalid={!!errors.confirm}
              {...register('confirm')}
            />
            <FormError>{errors.confirm?.message}</FormError>
          </div>
          <Button type="submit" fullWidth loading={isSubmitting}>
            Reset password
          </Button>
        </form>
      </CardContent>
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
