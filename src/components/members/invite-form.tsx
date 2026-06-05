'use client';

import { useState } from 'react';
import { motion } from 'framer-motion';
import { AlertTriangle, Mail, Plus, X } from 'lucide-react';

import { api, ApiError } from '@/lib/api-client';
import type {
  CreatedInvitationDto,
  EventInvitationDto,
  InviteMemberBody,
  PlanningRole,
} from '@/lib/api-types';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Segmented } from '@/components/ui/segmented';
import { FormErrorBanner } from '@/components/ui/form-error';
import { ShareLinkPanel } from './share-link-panel';

interface InviteFormProps {
  eventId: string;
  onInvited: (invitation: EventInvitationDto) => void;
}

const ROLES: { value: PlanningRole; label: string }[] = [
  { value: 'contributor', label: 'Contributor' },
  { value: 'observer', label: 'Observer' },
  { value: 'admin', label: 'Admin' },
];

export function InviteForm({ eventId, onInvited }: InviteFormProps) {
  const [open, setOpen] = useState(false);
  const [email, setEmail] = useState('');
  const [role, setRole] = useState<PlanningRole>('contributor');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [emailFallback, setEmailFallback] = useState<{
    email: string;
    acceptUrl: string;
    emailError?: string;
  } | null>(null);

  function reset() {
    setEmail('');
    setRole('contributor');
    setError(null);
  }

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    const trimmed = email.trim().toLowerCase();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmed)) {
      setError('Enter a valid email.');
      return;
    }
    setSubmitting(true);
    try {
      const body: InviteMemberBody = { email: trimmed, role };
      const created = await api<CreatedInvitationDto>(
        `/events/${eventId}/members/invitations`,
        { method: 'POST', body },
      );
      onInvited(created);

      if (created.emailSent) {
        // Clean path — close the form.
        reset();
        setOpen(false);
      } else {
        // Email failed but invitation exists. Keep the form mounted so the
        // admin can copy the link.
        setEmailFallback({
          email: trimmed,
          acceptUrl: created.acceptUrl,
          emailError: created.emailError,
        });
      }
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Could not save invitation.');
    } finally {
      setSubmitting(false);
    }
  }

  function closeFallback() {
    setEmailFallback(null);
    reset();
    setOpen(false);
  }

  if (!open && !emailFallback) {
    return (
      <Button onClick={() => setOpen(true)}>
        <Plus className="h-4 w-4" /> Invite a planning member
      </Button>
    );
  }

  // Email failed → show the share-the-link panel so admin can copy + send manually.
  if (emailFallback) {
    return (
      <motion.div
        initial={{ opacity: 0, y: 6 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.2, ease: [0.2, 0, 0, 1] }}
        className="rounded-md border-2 border-warning/40 bg-warning/5 p-6"
      >
        <div className="flex items-start gap-3">
          <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-warning" aria-hidden />
          <div className="min-w-0 flex-1">
            <h3 className="font-sans text-lg font-bold text-ink">Invitation saved — email didn't send</h3>
            <p className="mt-1 font-serif text-md text-ink-soft">
              The invitation row is created for <strong>{emailFallback.email}</strong>, but Resend
              couldn't deliver the email{emailFallback.emailError ? ` (${emailFallback.emailError})` : ''}.
              Copy this link and share it via WhatsApp, Slack, or any other channel:
            </p>
          </div>
        </div>

        <ShareLinkPanel url={emailFallback.acceptUrl} className="mt-5" />

        <p className="mt-4 font-sans text-xs text-ink-muted">
          Tip: Resend's free tier only delivers to your own account email until you verify a sending
          domain. Add a domain in Resend dashboard → Domains for production use.
        </p>

        <div className="mt-5 flex justify-end">
          <Button variant="ghost" onClick={closeFallback}>
            Done
          </Button>
        </div>
      </motion.div>
    );
  }

  return (
    <motion.form
      onSubmit={onSubmit}
      initial={{ opacity: 0, y: 6 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.2, ease: [0.2, 0, 0, 1] }}
      className="rounded-md border-2 border-accent/40 bg-accent/5 p-6"
    >
      <div className="mb-4 flex items-baseline justify-between">
        <h3 className="font-sans text-lg font-bold text-ink">Invite a planning member</h3>
        <button
          type="button"
          onClick={() => {
            reset();
            setOpen(false);
          }}
          className="rounded-full p-1 text-ink-muted transition-colors hover:bg-bg-soft hover:text-ink"
          aria-label="Cancel"
        >
          <X className="h-4 w-4" />
        </button>
      </div>

      <FormErrorBanner>{error}</FormErrorBanner>

      <div>
        <Label htmlFor="invite-email">Email</Label>
        <div className="relative">
          <Mail className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-muted" />
          <Input
            id="invite-email"
            type="email"
            autoFocus
            placeholder="tunde@example.com"
            className="pl-10"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
          />
        </div>
      </div>

      <div className="mt-4">
        <Label>Role</Label>
        <Segmented value={role} onChange={setRole} options={ROLES} ariaLabel="Member role" />
        <p className="mt-2 font-sans text-sm text-ink-muted">
          Contributors propose + object. Observers can read but don't count toward the even-member rule.
          Admins can invite + remove others.
        </p>
      </div>

      <div className="mt-5 flex justify-end gap-2">
        <Button
          type="button"
          variant="ghost"
          onClick={() => {
            reset();
            setOpen(false);
          }}
          disabled={submitting}
        >
          Cancel
        </Button>
        <Button type="submit" loading={submitting}>
          Send invitation
        </Button>
      </div>
    </motion.form>
  );
}
