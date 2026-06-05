'use client';

import { useState } from 'react';
import { motion } from 'framer-motion';
import { X, Flag } from 'lucide-react';

import { api, ApiError } from '@/lib/api-client';
import type { CreateObjectionBody, ObjectionDto } from '@/lib/api-types';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { FormErrorBanner } from '@/components/ui/form-error';

interface ObjectFormProps {
  proposalId: string;
  onCreated: (objection: ObjectionDto) => void;
}

export function ObjectForm({ proposalId, onCreated }: ObjectFormProps) {
  const [open, setOpen] = useState(false);
  const [reason, setReason] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setSubmitting(true);
    try {
      const body: CreateObjectionBody = {};
      if (reason.trim()) body.reason = reason.trim();
      const created = await api<ObjectionDto>(`/proposals/${proposalId}/objections`, {
        method: 'POST',
        body,
      });
      onCreated(created);
      setReason('');
      setOpen(false);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Could not raise the objection.');
    } finally {
      setSubmitting(false);
    }
  }

  if (!open) {
    return (
      <Button variant="ghost" size="sm" onClick={() => setOpen(true)}>
        <Flag className="h-3.5 w-3.5" /> Object
      </Button>
    );
  }

  return (
    <motion.form
      onSubmit={onSubmit}
      initial={{ opacity: 0, height: 0 }}
      animate={{ opacity: 1, height: 'auto' }}
      transition={{ duration: 0.2, ease: [0.2, 0, 0, 1] }}
      className="mt-3 overflow-hidden rounded border border-warning/30 bg-warning/5 p-4"
    >
      <div className="mb-3 flex items-baseline justify-between">
        <h4 className="font-sans text-sm font-semibold text-warning-ink">Raise an objection</h4>
        <button
          type="button"
          onClick={() => {
            setReason('');
            setOpen(false);
          }}
          className="rounded-full p-1 text-ink-muted transition-colors hover:bg-bg-soft hover:text-ink"
          aria-label="Cancel"
        >
          <X className="h-3.5 w-3.5" />
        </button>
      </div>

      <FormErrorBanner>{error}</FormErrorBanner>

      <Label htmlFor={`obj-reason-${proposalId}`} className="text-xs">
        Reason (optional but strongly encouraged)
      </Label>
      <Textarea
        id={`obj-reason-${proposalId}`}
        autoFocus
        placeholder="What's not working about this one?"
        rows={2}
        maxLength={1000}
        value={reason}
        onChange={(e) => setReason(e.target.value)}
      />

      <div className="mt-3 flex justify-end gap-2">
        <Button
          type="button"
          variant="ghost"
          size="sm"
          onClick={() => {
            setReason('');
            setOpen(false);
          }}
          disabled={submitting}
        >
          Cancel
        </Button>
        <Button type="submit" size="sm" variant="danger" loading={submitting}>
          Raise objection
        </Button>
      </div>
    </motion.form>
  );
}
