'use client';

import { useState } from 'react';
import { motion } from 'framer-motion';
import { ClipboardPaste, Users, X } from 'lucide-react';

import { api, ApiError } from '@/lib/api-client';
import type {
  AddInviteeBody,
  AddInviteesResponse,
  BulkAddInviteesBody,
} from '@/lib/api-types';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { FormErrorBanner } from '@/components/ui/form-error';

interface BulkAddInviteesFormProps {
  eventId: string;
  onAdded: (results: AddInviteesResponse['results']) => void;
}

/**
 * Paste-many form. Accepts one entry per line in either:
 *   tunde@example.com
 *   Tunde Olamide <tunde@example.com>
 *   Tunde Olamide, tunde@example.com
 *
 * Parsing is forgiving — anything that doesn't yield an email is dropped
 * client-side; the server's per-row outcome list catches the rest.
 */
export function BulkAddInviteesForm({ eventId, onAdded }: BulkAddInviteesFormProps) {
  const [open, setOpen] = useState(false);
  const [text, setText] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  function reset() {
    setText('');
    setError(null);
  }

  function parse(raw: string): AddInviteeBody[] {
    return raw
      .split(/[\n,;]+/)
      .map((line) => line.trim())
      .filter(Boolean)
      .map((line) => {
        // "Name <email>"
        const angle = line.match(/^([^<]+?)\s*<\s*([^>\s]+)\s*>$/);
        if (angle) return { name: angle[1].trim(), email: angle[2].toLowerCase() };
        // "email"
        if (/^[^\s,]+@[^\s,]+$/.test(line)) return { email: line.toLowerCase() };
        // "Name, email" — last comma-separated token that looks like an email
        // is treated as the address; everything before it is the name.
        const tokens = line.split(/\s+/).filter(Boolean);
        const emailTok = tokens.find((t) => /^[^\s,]+@[^\s,]+$/.test(t));
        if (emailTok) {
          const name = tokens
            .filter((t) => t !== emailTok)
            .join(' ')
            .replace(/[,;]\s*$/, '')
            .trim();
          return { email: emailTok.toLowerCase(), name: name || undefined };
        }
        return null;
      })
      .filter((x): x is AddInviteeBody => x !== null);
  }

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);

    const parsed = parse(text);
    if (parsed.length === 0) {
      setError('Paste at least one email — one per line.');
      return;
    }
    if (parsed.length > 500) {
      setError('Up to 500 invitees per paste. Split it into batches.');
      return;
    }

    setSubmitting(true);
    try {
      const body: BulkAddInviteesBody = { invitees: parsed };
      const res = await api<AddInviteesResponse>(`/events/${eventId}/invitees/bulk`, {
        method: 'POST',
        body,
      });
      setSubmitting(false);
      reset();
      setOpen(false);
      onAdded(res.results);
      return;
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Could not add invitees.');
    } finally {
      setSubmitting(false);
    }
  }

  if (!open) {
    return (
      <Button variant="secondary" onClick={() => setOpen(true)}>
        <ClipboardPaste className="h-4 w-4" /> Paste a list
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
        <h3 className="inline-flex items-center gap-2 font-sans text-lg font-bold text-ink">
          <Users className="h-5 w-5 text-accent-ink" /> Paste a list
        </h3>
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
        <Label htmlFor="bulk-emails">Emails</Label>
        <Textarea
          id="bulk-emails"
          autoFocus
          rows={8}
          placeholder={
            "tunde@example.com\n" +
            "Ada Eze <ada@example.com>\n" +
            "Bola Adeyemi, bola@example.com"
          }
          value={text}
          onChange={(e) => setText(e.target.value)}
        />
        <p className="mt-2 font-sans text-sm text-ink-muted">
          One per line. Names are optional. Up to 500 per paste. Duplicates are silently
          skipped (we use the existing row), so you can re-paste safely.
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
          Add invitees
        </Button>
      </div>
    </motion.form>
  );
}
