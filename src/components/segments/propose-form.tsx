'use client';

import { useState } from 'react';
import { motion } from 'framer-motion';
import { Plus, X } from 'lucide-react';

import { api, ApiError } from '@/lib/api-client';
import type { CreateProposalBody, ProposalDto } from '@/lib/api-types';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { FormError, FormErrorBanner } from '@/components/ui/form-error';

interface ProposeFormProps {
  segmentId: string;
  onCreated: (proposal: ProposalDto) => void;
}

export function ProposeForm({ segmentId, onCreated }: ProposeFormProps) {
  const [open, setOpen] = useState(false);
  const [summary, setSummary] = useState('');
  const [notes, setNotes] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [summaryError, setSummaryError] = useState<string | null>(null);

  function reset() {
    setSummary('');
    setNotes('');
    setError(null);
    setSummaryError(null);
  }

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setSummaryError(null);
    const trimmed = summary.trim();
    if (!trimmed) {
      setSummaryError('Give it a short summary.');
      return;
    }
    setSubmitting(true);
    try {
      const body: CreateProposalBody = { summary: trimmed };
      if (notes.trim()) body.notes = notes.trim();
      const created = await api<ProposalDto>(`/segments/${segmentId}/proposals`, {
        method: 'POST',
        body,
      });
      onCreated(created);
      reset();
      setOpen(false);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Could not save the proposal.');
    } finally {
      setSubmitting(false);
    }
  }

  if (!open) {
    return (
      <Button variant="secondary" size="lg" onClick={() => setOpen(true)} fullWidth>
        <Plus className="h-4 w-4" /> Propose an alternative
      </Button>
    );
  }

  return (
    <motion.form
      onSubmit={onSubmit}
      initial={{ opacity: 0, y: 6 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.2, ease: [0.2, 0, 0, 1] }}
      className="rounded-md border-2 border-accent/50 bg-accent/5 p-6"
    >
      <div className="mb-4 flex items-baseline justify-between">
        <h3 className="font-sans text-lg font-bold text-ink">New proposal</h3>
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
        <Label htmlFor="proposal-summary">Summary</Label>
        <Input
          id="proposal-summary"
          autoFocus
          placeholder="e.g. Lola's Rooftop, Yaba"
          maxLength={200}
          value={summary}
          onChange={(e) => setSummary(e.target.value)}
          invalid={!!summaryError}
        />
        <FormError>{summaryError}</FormError>
      </div>

      <div className="mt-4">
        <Label htmlFor="proposal-notes">Context (optional)</Label>
        <Textarea
          id="proposal-notes"
          placeholder="Why this one? Anything members should know — cost estimate, capacity, links."
          rows={3}
          maxLength={2000}
          value={notes}
          onChange={(e) => setNotes(e.target.value)}
        />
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
          Add proposal
        </Button>
      </div>
    </motion.form>
  );
}
