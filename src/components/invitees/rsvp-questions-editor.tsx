'use client';

import { useEffect, useState } from 'react';
import { motion, AnimatePresence, Reorder } from 'framer-motion';
import {
  CheckSquare,
  ChevronDown,
  GripVertical,
  Plus,
  Type as TypeIcon,
  X,
} from 'lucide-react';

import { api, ApiError } from '@/lib/api-client';
import type {
  EventDto,
  RsvpQuestionDto,
  RsvpQuestionType,
  RsvpQuestionsResponse,
  SetRsvpQuestionsBody,
} from '@/lib/api-types';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { FormErrorBanner } from '@/components/ui/form-error';
import { useDialog } from '@/components/dialog-provider';

interface Props {
  event: EventDto;
  onSaved: () => void;
}

const TYPE_META: Record<RsvpQuestionType, { label: string; icon: typeof TypeIcon }> = {
  text: { label: 'Text answer', icon: TypeIcon },
  select: { label: 'Multiple choice', icon: CheckSquare },
};

/**
 * Tier-gated questions editor. Renders three states:
 *
 *  - Not Occasion+: a quiet upgrade hint
 *  - Occasion+ with no questions yet: an "Add a question" CTA
 *  - Occasion+ with questions: collapsible editor (drag-to-reorder, add/remove, edit per row)
 *
 * Save is a single PUT — full replacement of the question set, like the
 * backend expects. Cap is enforced both client-side (button disabled) and
 * server-side (403 with a friendly message).
 */
export function RsvpQuestionsEditor({ event, onSaved }: Props) {
  const { confirm } = useDialog();

  const features = event.features as
    | { invitees?: { customQuestions?: number | null } }
    | undefined;
  const cap = features?.invitees?.customQuestions ?? 0;
  const canEdit = cap !== 0; // 0 = Free/Gathering; null = unlimited; >0 = capped

  const [open, setOpen] = useState(false);
  const [draft, setDraft] = useState<RsvpQuestionDto[]>([]);
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [originalJson, setOriginalJson] = useState<string>('[]');

  // Load existing questions on first open.
  useEffect(() => {
    if (!open) return;
    setLoading(true);
    setError(null);
    void (async () => {
      try {
        const res = await api<RsvpQuestionsResponse>(
          `/events/${event.id}/invitees/questions`,
        );
        setDraft(res.questions);
        setOriginalJson(JSON.stringify(res.questions));
      } catch (err) {
        setError(err instanceof ApiError ? err.message : 'Could not load questions.');
      } finally {
        setLoading(false);
      }
    })();
  }, [open, event.id]);

  const dirty = JSON.stringify(draft) !== originalJson;
  const atCap = cap !== null && draft.length >= cap;

  function addQuestion() {
    setDraft((prev) => [
      ...prev,
      {
        id: `q_${Math.random().toString(36).slice(2, 8)}`,
        label: '',
        type: 'text',
        required: false,
      },
    ]);
  }

  function updateQuestion(idx: number, patch: Partial<RsvpQuestionDto>) {
    setDraft((prev) => prev.map((q, i) => (i === idx ? { ...q, ...patch } : q)));
  }

  function removeQuestion(idx: number) {
    setDraft((prev) => prev.filter((_, i) => i !== idx));
  }

  async function save() {
    setError(null);

    // Quick client-side checks for friendlier messages than 400s.
    for (const q of draft) {
      if (!q.label.trim()) {
        setError('Every question needs a label.');
        return;
      }
      if (q.type === 'select' && (!q.options || q.options.length === 0)) {
        setError(`"${q.label}" is multiple choice — add at least one option.`);
        return;
      }
    }
    if (new Set(draft.map((q) => q.id)).size !== draft.length) {
      setError('Two questions share the same id. Try removing and re-adding one.');
      return;
    }

    setSaving(true);
    try {
      const body: SetRsvpQuestionsBody = { questions: draft };
      const res = await api<RsvpQuestionsResponse>(
        `/events/${event.id}/invitees/questions`,
        { method: 'PUT', body },
      );
      setDraft(res.questions);
      setOriginalJson(JSON.stringify(res.questions));
      onSaved();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Could not save.');
    } finally {
      setSaving(false);
    }
  }

  async function discard() {
    if (!dirty) {
      setOpen(false);
      return;
    }
    const ok = await confirm({
      kind: 'destructive',
      title: 'Discard changes?',
      description: 'Your edits to the questions will be lost.',
      confirmLabel: 'Discard',
      cancelLabel: 'Keep editing',
    });
    if (ok) {
      setDraft(JSON.parse(originalJson));
      setOpen(false);
    }
  }

  // ── Render ─────────────────────────────────────────────────────────

  if (!canEdit) {
    return (
      <div className="rounded-md border border-rule bg-bg-soft p-4">
        <h3 className="font-sans text-md font-bold text-ink">Custom RSVP questions</h3>
        <p className="mt-1 font-sans text-sm text-ink-muted">
          Tip: upgrade to <strong>Occasion</strong> to ask invitees up to 3 custom questions
          (dietary, +1, t-shirt size, anything). <strong>Production</strong> gives you 10.
        </p>
      </div>
    );
  }

  return (
    <section className="rounded-md border border-rule bg-bg p-5">
      <header className="flex flex-wrap items-baseline justify-between gap-3">
        <div className="min-w-0">
          <h3 className="font-sans text-md font-bold text-ink">Custom RSVP questions</h3>
          <p className="mt-1 font-sans text-sm text-ink-muted">
            Asked on the public RSVP page when an invitee picks Going or Maybe.{' '}
            <span className="text-ink-soft">
              {cap === null ? 'Unlimited' : `Up to ${cap}`}
              {draft.length > 0 && ` · ${draft.length} now`}
            </span>
          </p>
        </div>
        <Button
          variant={open ? 'ghost' : 'secondary'}
          size="sm"
          onClick={() => (open ? void discard() : setOpen(true))}
        >
          <ChevronDown
            className={`h-4 w-4 transition-transform ${open ? 'rotate-180' : ''}`}
          />
          {open ? 'Done' : 'Manage questions'}
        </Button>
      </header>

      <AnimatePresence initial={false}>
        {open && (
          <motion.div
            key="editor"
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: 'auto', opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: 0.24, ease: [0.2, 0, 0, 1] }}
            className="overflow-hidden"
          >
            <div className="pt-5">
              <FormErrorBanner>{error}</FormErrorBanner>

              {loading ? (
                <p className="font-sans text-sm text-ink-muted">Loading…</p>
              ) : draft.length === 0 ? (
                <div className="rounded-md border-2 border-dashed border-rule bg-bg-soft p-8 text-center">
                  <p className="font-sans text-md text-ink">No questions yet.</p>
                  <p className="mx-auto mt-1 max-w-sm font-serif text-sm text-ink-soft">
                    Add one to start collecting dietary preferences, plus-ones, anything.
                  </p>
                  <Button className="mt-4" size="sm" onClick={addQuestion}>
                    <Plus className="h-4 w-4" /> Add a question
                  </Button>
                </div>
              ) : (
                <Reorder.Group
                  axis="y"
                  values={draft}
                  onReorder={setDraft}
                  className="space-y-3"
                >
                  {draft.map((q, i) => (
                    <Reorder.Item key={q.id} value={q}>
                      <QuestionRow
                        question={q}
                        onChange={(patch) => updateQuestion(i, patch)}
                        onRemove={() => removeQuestion(i)}
                      />
                    </Reorder.Item>
                  ))}
                </Reorder.Group>
              )}

              {draft.length > 0 && (
                <div className="mt-5 flex flex-wrap items-center justify-between gap-3">
                  <Button
                    variant="secondary"
                    size="sm"
                    onClick={addQuestion}
                    disabled={atCap}
                  >
                    <Plus className="h-4 w-4" /> Add a question
                  </Button>
                  {atCap && (
                    <p className="font-sans text-xs text-ink-muted">
                      Tier cap reached. Upgrade to add more.
                    </p>
                  )}
                  <Button size="sm" onClick={save} loading={saving} disabled={!dirty}>
                    Save {dirty && `(${draft.length})`}
                  </Button>
                </div>
              )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </section>
  );
}

function QuestionRow({
  question,
  onChange,
  onRemove,
}: {
  question: RsvpQuestionDto;
  onChange: (patch: Partial<RsvpQuestionDto>) => void;
  onRemove: () => void;
}) {
  const Icon = TYPE_META[question.type].icon;
  return (
    <div className="flex items-stretch gap-2 rounded-md border border-rule bg-bg-soft p-3">
      <span className="flex cursor-grab items-center pl-1 pr-2 text-ink-muted active:cursor-grabbing">
        <GripVertical className="h-4 w-4" aria-hidden />
      </span>

      <div className="min-w-0 flex-1 space-y-2">
        <div className="grid gap-2 sm:grid-cols-[1fr_220px]">
          <div>
            <Label htmlFor={`q-${question.id}-label`} className="sr-only">
              Question
            </Label>
            <Input
              id={`q-${question.id}-label`}
              placeholder="e.g. Any dietary requirements?"
              value={question.label}
              onChange={(e) => onChange({ label: e.target.value })}
              maxLength={200}
            />
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() =>
                onChange({
                  type: question.type === 'text' ? 'select' : 'text',
                  options: question.type === 'text' ? [''] : undefined,
                })
              }
              className="inline-flex h-9 flex-1 items-center justify-center gap-1.5 rounded border border-rule bg-bg px-3 font-sans text-sm text-ink hover:bg-bg-raised"
              aria-label={`Type: ${TYPE_META[question.type].label}`}
            >
              <Icon className="h-3.5 w-3.5" strokeWidth={2.25} />
              {TYPE_META[question.type].label}
            </button>
            <label className="inline-flex cursor-pointer select-none items-center gap-1.5 font-sans text-sm text-ink-soft">
              <input
                type="checkbox"
                checked={question.required}
                onChange={(e) => onChange({ required: e.target.checked })}
                className="h-4 w-4"
              />
              Required
            </label>
          </div>
        </div>

        {question.type === 'select' && (
          <SelectOptionsEditor
            options={question.options ?? []}
            onChange={(options) => onChange({ options })}
          />
        )}
      </div>

      <button
        type="button"
        onClick={onRemove}
        className="rounded-full p-1 text-ink-muted transition-colors hover:bg-bg hover:text-danger"
        aria-label="Remove question"
      >
        <X className="h-4 w-4" />
      </button>
    </div>
  );
}

function SelectOptionsEditor({
  options,
  onChange,
}: {
  options: string[];
  onChange: (next: string[]) => void;
}) {
  const atCap = options.length >= 8;
  return (
    <div className="space-y-1.5">
      {options.map((opt, i) => (
        <div key={i} className="flex items-center gap-2">
          <Input
            placeholder={`Option ${i + 1}`}
            value={opt}
            onChange={(e) =>
              onChange(options.map((o, j) => (j === i ? e.target.value : o)))
            }
            maxLength={80}
            className="text-sm"
          />
          <button
            type="button"
            onClick={() => onChange(options.filter((_, j) => j !== i))}
            className="rounded-full p-1 text-ink-muted hover:bg-bg hover:text-danger"
            aria-label="Remove option"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        </div>
      ))}
      <button
        type="button"
        onClick={() => onChange([...options, ''])}
        disabled={atCap}
        className="link inline-flex items-center gap-1 font-sans text-xs disabled:opacity-50"
      >
        <Plus className="h-3 w-3" /> Add option {atCap && '(8 max)'}
      </button>
    </div>
  );
}
