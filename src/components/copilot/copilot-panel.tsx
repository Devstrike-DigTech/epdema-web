'use client';

import { useState } from 'react';
import { Sparkles, Wand2 } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';

import { api, ApiError } from '@/lib/api-client';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { useToast } from '@/components/toast-provider';
import type { EventType } from '@/lib/api-types';

export interface CopilotDraft {
  title: string;
  eventType: string;
  scheduledDate: string | null;
  description: string | null;
  segments: { segmentType: string; title: string; description: string }[];
  costCents: number;
}

interface Props {
  onDraftAccepted: (draft: {
    title: string;
    eventType: EventType;
    scheduledDate: string | null;
    description: string | null;
    suggestedSegments: { segmentType: string; title: string; description: string }[];
  }) => void;
}

const EVENT_TYPES = [
  'wedding',
  'birthday',
  'offsite',
  'hangout',
  'conference',
  'reunion',
  'fundraiser',
  'other',
] as const;

/**
 * Phase 6·C — "Help me plan this" panel that sits at the top of the
 * /events/new wizard. Calls the Opus-backed copilot, lets the user accept
 * the returned scaffold (fills the form fields below), and stashes the
 * suggested segments for auto-creation after the event commits.
 *
 * Component-local panel state instead of a global modal — the input is a
 * single textarea and the result is a card-rich list. A confirm dialog
 * would feel wrong.
 */
export function CopilotPanel({ onDraftAccepted }: Props) {
  const { toast } = useToast();
  const [open, setOpen] = useState(false);
  const [description, setDescription] = useState('');
  const [loading, setLoading] = useState(false);
  const [draft, setDraft] = useState<CopilotDraft | null>(null);

  async function generate() {
    if (description.trim().length < 10) {
      toast.warning('Tell me a bit more', 'At least 10 characters of context.');
      return;
    }
    setLoading(true);
    try {
      const res = await api<CopilotDraft>('/copilot/draft-event', {
        method: 'POST',
        body: { description: description.trim() },
      });
      setDraft(res);
    } catch (err) {
      const msg = err instanceof ApiError ? err.message : 'Unknown error';
      if (err instanceof ApiError && err.status === 429) {
        toast.warning('Slow down — or you hit the daily AI cap', msg);
      } else {
        toast.error("Copilot couldn't draft this", msg);
      }
    } finally {
      setLoading(false);
    }
  }

  function accept() {
    if (!draft) return;
    const type = (EVENT_TYPES as readonly string[]).includes(draft.eventType)
      ? (draft.eventType as EventType)
      : ('other' as EventType);
    onDraftAccepted({
      title: draft.title,
      eventType: type,
      scheduledDate: draft.scheduledDate,
      description: draft.description,
      suggestedSegments: draft.segments,
    });
    toast.success(
      "Filled in from copilot",
      'Tweak anything you like before continuing.',
    );
    setOpen(false);
    setDraft(null);
    setDescription('');
  }

  return (
    <div className="mb-7 rounded-md border border-accent/30 bg-accent/5 p-4">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        className="flex w-full items-center justify-between gap-3 text-left"
      >
        <div className="flex items-center gap-2">
          <Sparkles className="h-4 w-4 text-accent-ink" />
          <span className="font-sans text-sm font-semibold text-ink">
            Help me plan this
          </span>
          <span className="rounded-full bg-accent/10 px-2 py-0.5 font-sans text-[10px] font-semibold uppercase tracking-wider text-accent-ink">
            AI
          </span>
        </div>
        <span className="font-sans text-xs text-ink-muted">
          {open ? 'Hide' : 'Describe and we\'ll draft the scaffolding'}
        </span>
      </button>

      <AnimatePresence initial={false}>
        {open && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: 'auto', opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: 0.2, ease: [0.2, 0, 0, 1] }}
            className="overflow-hidden"
          >
            <div className="mt-3 space-y-3">
              <div>
                <Label htmlFor="copilot-desc">Tell me about your event</Label>
                <textarea
                  id="copilot-desc"
                  rows={4}
                  className="w-full resize-y rounded-md border border-rule bg-bg p-3 font-sans text-sm text-ink focus:border-accent focus:outline-none focus:ring-2 focus:ring-accent/30"
                  placeholder="30th birthday for my partner Bola, surprise-style, ~40 close friends, modest budget, somewhere in Lekki, last Saturday of July."
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  disabled={loading}
                />
                <p className="mt-1 font-sans text-xs text-ink-muted">
                  Mention guest count, vibe, budget, and rough date. The copilot
                  uses this to suggest a starting structure.
                </p>
              </div>

              <Button
                type="button"
                onClick={generate}
                loading={loading}
                disabled={loading}
              >
                <Wand2 className="h-4 w-4" />
                {draft ? 'Re-draft' : 'Draft with AI'}
              </Button>

              {draft && (
                <div className="space-y-3 rounded-md border border-rule bg-bg p-4">
                  <div className="flex items-baseline justify-between gap-3">
                    <h4 className="font-sans text-sm font-semibold text-ink">
                      Draft preview
                    </h4>
                    <span className="font-sans text-xs text-ink-muted">
                      ≈ {draft.costCents}¢
                    </span>
                  </div>
                  <dl className="space-y-1 font-sans text-sm">
                    <Row label="Title" value={draft.title} />
                    <Row label="Type" value={draft.eventType} />
                    <Row label="Date" value={draft.scheduledDate ?? '— let the group decide'} />
                    {draft.description && (
                      <Row label="Notes" value={draft.description} multiline />
                    )}
                  </dl>
                  {draft.segments.length > 0 && (
                    <div>
                      <p className="font-sans text-xs font-semibold uppercase tracking-wider text-ink-muted">
                        Suggested segments to plan
                      </p>
                      <ul className="mt-2 space-y-1">
                        {draft.segments.map((s, i) => (
                          <li
                            key={i}
                            className="font-sans text-sm text-ink-soft"
                          >
                            <span className="font-medium text-ink">{s.title}</span>
                            <span className="ml-2 text-ink-muted">— {s.description}</span>
                          </li>
                        ))}
                      </ul>
                      <p className="mt-2 font-sans text-xs text-ink-muted">
                        We&apos;ll create these for you once the event is set up.
                      </p>
                    </div>
                  )}
                  <div className="flex justify-end gap-2">
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      onClick={() => setDraft(null)}
                    >
                      Discard
                    </Button>
                    <Button type="button" size="sm" onClick={accept}>
                      Use this draft
                    </Button>
                  </div>
                </div>
              )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

function Row({ label, value, multiline }: { label: string; value: string; multiline?: boolean }) {
  return (
    <div className={multiline ? '' : 'flex gap-3'}>
      <dt className="min-w-[60px] font-sans text-xs uppercase tracking-wider text-ink-muted">
        {label}
      </dt>
      <dd className="font-sans text-sm text-ink">{value}</dd>
    </div>
  );
}
