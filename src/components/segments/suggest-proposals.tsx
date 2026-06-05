'use client';

import { useState } from 'react';
import { Sparkles, X } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';

import { api, ApiError } from '@/lib/api-client';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { useToast } from '@/components/toast-provider';

interface SuggestionCandidate {
  summary: string;
  notes: string;
  reason: string;
  typed?: Record<string, unknown>;
}

interface SuggestionsResponse {
  candidates: SuggestionCandidate[];
  costCents: number;
}

interface Props {
  eventId: string;
  segmentId: string;
  /** Tier-gated visibility — only mounted when `features.ai.perSegmentSuggestions` is true. */
  onProposalCreated?: () => void;
}

/**
 * Phase 6·B — "✨ Suggest" button next to the propose form. Opens an inline
 * panel that calls the AI suggestions endpoint, lists 3-5 candidates with a
 * "Use this" action that materialises each into a real proposal via the
 * existing POST endpoint.
 *
 * The component owns the panel state instead of routing through a global
 * dialog because the candidate list is form-rich (multi-card layout, an
 * optional steer input, per-card actions) — wrapping it in a one-shot
 * confirm dialog would lose all of that.
 */
export function SuggestProposalsButton({ eventId, segmentId, onProposalCreated }: Props) {
  const { toast } = useToast();
  const [open, setOpen] = useState(false);
  const [steer, setSteer] = useState('');
  const [loading, setLoading] = useState(false);
  const [candidates, setCandidates] = useState<SuggestionCandidate[] | null>(null);
  const [costCents, setCostCents] = useState<number | null>(null);
  const [creating, setCreating] = useState<number | null>(null);

  async function runSuggestions() {
    setLoading(true);
    try {
      const res = await api<SuggestionsResponse>(
        `/events/${eventId}/segments/${segmentId}/suggestions`,
        { method: 'POST', body: { steer: steer.trim() || undefined } },
      );
      setCandidates(res.candidates);
      setCostCents(res.costCents);
      if (res.candidates.length === 0) {
        toast.info(
          'No suggestions',
          'The model declined to suggest anything for this segment — try a more specific steer.',
        );
      }
    } catch (err) {
      const msg = err instanceof ApiError ? err.message : 'Unknown error';
      if (err instanceof ApiError && err.status === 429) {
        toast.warning('Slow down', msg);
      } else {
        toast.error("Couldn't get suggestions", msg);
      }
    } finally {
      setLoading(false);
    }
  }

  async function useCandidate(c: SuggestionCandidate, idx: number) {
    setCreating(idx);
    try {
      // Proposals are addressed by segmentId alone (per the OpenAPI contract:
      // POST /segments/{segmentId}/proposals) — NOT nested under /events/:id.
      // The extra prefix here was 404ing ("Cannot POST …/proposals").
      await api(`/segments/${segmentId}/proposals`, {
        method: 'POST',
        body: {
          summary: c.summary,
          notes: c.notes,
          ...(c.typed && { typed: c.typed }),
        },
      });
      toast.success('Proposal added', c.summary);
      onProposalCreated?.();
      // Remove the picked candidate from the list so users can pick more.
      setCandidates((prev) => (prev ?? []).filter((_, i) => i !== idx));
    } catch (err) {
      toast.error(
        "Couldn't create proposal",
        err instanceof ApiError ? err.message : 'Unknown error',
      );
    } finally {
      setCreating(null);
    }
  }

  return (
    <div>
      <Button
        type="button"
        variant="ghost"
        size="sm"
        onClick={() => {
          setOpen((v) => !v);
          if (!open && candidates === null) void runSuggestions();
        }}
      >
        <Sparkles className="h-4 w-4" />
        {open ? 'Hide AI suggestions' : 'Suggest with AI'}
      </Button>

      <AnimatePresence initial={false}>
        {open && (
          <motion.div
            key="suggestion-panel"
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: 'auto', opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: 0.2, ease: [0.2, 0, 0, 1] }}
            className="overflow-hidden"
          >
            <div className="mt-3 rounded-md border border-rule bg-bg-soft p-4">
              <div className="flex flex-wrap items-end gap-3">
                <div className="min-w-0 flex-1">
                  <Label htmlFor="steer">Optional steer</Label>
                  <Input
                    id="steer"
                    placeholder='e.g. "focus on outdoor venues"'
                    value={steer}
                    onChange={(e) => setSteer(e.target.value)}
                    disabled={loading}
                  />
                </div>
                <Button
                  type="button"
                  size="sm"
                  onClick={runSuggestions}
                  loading={loading}
                  disabled={loading}
                >
                  {candidates === null ? 'Get suggestions' : 'Re-roll'}
                </Button>
              </div>

              {costCents !== null && (
                <p className="mt-2 font-sans text-xs text-ink-muted">
                  This run cost ≈ {costCents}¢. Per-event AI budget is $0.50 ÷
                  about 50 calls.
                </p>
              )}

              <ul className="mt-4 space-y-3">
                {candidates?.map((c, i) => (
                  <li
                    key={i}
                    className="rounded-md border border-rule bg-bg p-4"
                  >
                    <div className="flex items-start justify-between gap-3">
                      <h4 className="font-sans text-sm font-semibold text-ink">
                        {c.summary}
                      </h4>
                      <Button
                        type="button"
                        size="sm"
                        onClick={() => useCandidate(c, i)}
                        loading={creating === i}
                        disabled={creating !== null}
                      >
                        Use this
                      </Button>
                    </div>
                    <p className="mt-2 font-sans text-sm text-ink-soft">{c.notes}</p>
                    <p className="mt-2 font-sans text-xs text-ink-muted">
                      <span className="font-medium text-accent-ink">Why: </span>
                      {c.reason}
                    </p>
                  </li>
                ))}
                {candidates?.length === 0 && !loading && (
                  <li className="rounded-md border border-dashed border-rule bg-bg p-4 text-center font-sans text-sm text-ink-muted">
                    No candidates. Try a more specific steer.
                  </li>
                )}
              </ul>

              {candidates !== null && (
                <div className="mt-3 flex justify-end">
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    onClick={() => {
                      setOpen(false);
                      setCandidates(null);
                      setSteer('');
                      setCostCents(null);
                    }}
                  >
                    <X className="h-4 w-4" /> Done
                  </Button>
                </div>
              )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
