'use client';

import { useState } from 'react';
import { motion } from 'framer-motion';
import { Mail, Plus, User, X } from 'lucide-react';

import { api, ApiError } from '@/lib/api-client';
import type {
  AddInviteeBody,
  AddInviteesResponse,
} from '@/lib/api-types';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { FormErrorBanner } from '@/components/ui/form-error';

interface AddInviteeFormProps {
  eventId: string;
  onAdded: (results: AddInviteesResponse['results']) => void;
}

/**
 * Single-row "add invitee" form. For pasting many at once, use BulkAddInviteesForm.
 * Closes itself after a successful add and reports per-row outcomes to the parent
 * so the page can show a toast like "Added 1 / Skipped 0 / Invalid 0".
 */
export function AddInviteeForm({ eventId, onAdded }: AddInviteeFormProps) {
  const [open, setOpen] = useState(false);
  const [email, setEmail] = useState('');
  const [name, setName] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  function reset() {
    setEmail('');
    setName('');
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
      const body: AddInviteeBody = { email: trimmed, name: name.trim() || undefined };
      const res = await api<AddInviteesResponse>(`/events/${eventId}/invitees`, {
        method: 'POST',
        body,
      });
      // Surface invalid rows in-form so admin sees why nothing happened.
      const bad = res.results.find((r) => r.outcome === 'invalid');
      if (bad) {
        setError(bad.reason ?? 'Could not add this invitee.');
        return;
      }
      setSubmitting(false); // unlock before parent callback
      reset();
      setOpen(false);
      onAdded(res.results);
      return;
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Could not add invitee.');
    } finally {
      setSubmitting(false);
    }
  }

  if (!open) {
    return (
      <Button onClick={() => setOpen(true)}>
        <Plus className="h-4 w-4" /> Add an invitee
      </Button>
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
        <h3 className="font-sans text-lg font-bold text-ink">Add an invitee</h3>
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

      <div className="grid gap-4 sm:grid-cols-[1fr_1fr]">
        <div>
          <Label htmlFor="invitee-email">Email</Label>
          <div className="relative">
            <Mail className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-muted" />
            <Input
              id="invitee-email"
              type="email"
              autoFocus
              placeholder="tunde@example.com"
              className="pl-10"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
            />
          </div>
        </div>
        <div>
          <Label htmlFor="invitee-name">Name (optional)</Label>
          <div className="relative">
            <User className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-muted" />
            <Input
              id="invitee-name"
              type="text"
              placeholder="Tunde Olamide"
              className="pl-10"
              value={name}
              onChange={(e) => setName(e.target.value)}
            />
          </div>
        </div>
      </div>

      <p className="mt-3 font-sans text-sm text-ink-muted">
        They'll appear in the list right away. Use <strong>Send invitations</strong> to email the
        RSVP link.
      </p>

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
          Add invitee
        </Button>
      </div>
    </motion.form>
  );
}
