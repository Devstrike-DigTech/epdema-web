'use client';

import { useState } from 'react';
import { motion } from 'framer-motion';
import { Plus, X } from 'lucide-react';

import { api, ApiError } from '@/lib/api-client';
import type {
  CreateSegmentBody,
  SegmentDto,
  UpdateSegmentBody,
} from '@/lib/api-types';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Segmented } from '@/components/ui/segmented';
import { FormError, FormErrorBanner } from '@/components/ui/form-error';

/**
 * Known types get a meaningful icon (segment-icons.tsx). "custom" or anything
 * else falls back to a generic icon — type is free-form on the server.
 */
const KNOWN_TYPES = [
  { value: 'date_time', label: 'Date' },
  { value: 'venue', label: 'Venue' },
  { value: 'budget', label: 'Budget' },
  { value: 'agenda', label: 'Agenda' },
  { value: 'guest_list', label: 'Guests' },
  { value: 'roles', label: 'Roles' },
  { value: 'theme', label: 'Theme' },
  { value: 'travel', label: 'Travel' },
  { value: 'custom', label: 'Custom' },
];

interface CreateProps {
  mode: 'create';
  eventId: string;
  onCreated: (segment: SegmentDto) => void;
  onCancel: () => void;
}

interface EditProps {
  mode: 'edit';
  eventId: string;
  segment: SegmentDto;
  onUpdated: (segment: SegmentDto) => void;
  onCancel: () => void;
}

export type SegmentFormProps = CreateProps | EditProps;

export function SegmentForm(props: SegmentFormProps) {
  const initial = props.mode === 'edit' ? props.segment : null;
  const [title, setTitle] = useState(initial?.title ?? '');
  const [segmentType, setSegmentType] = useState<string>(initial?.segmentType ?? 'custom');
  const [description, setDescription] = useState(initial?.description ?? '');
  const [titleError, setTitleError] = useState<string | null>(null);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSubmitError(null);
    setTitleError(null);
    const trimmedTitle = title.trim();
    if (!trimmedTitle) {
      setTitleError('Give the segment a name.');
      return;
    }
    setSubmitting(true);
    try {
      if (props.mode === 'create') {
        const body: CreateSegmentBody = {
          title: trimmedTitle,
          segmentType,
          ...(description.trim() && { description: description.trim() }),
        };
        const created = await api<SegmentDto>(`/events/${props.eventId}/segments`, {
          method: 'POST',
          body,
        });
        // Reset internal state + flip submitting BEFORE calling onCreated.
        // The parent will unmount us in response; doing it in this order
        // means React doesn't see a state update on an unmounted component
        // and the form is in a clean state if it does survive somehow.
        setTitle('');
        setDescription('');
        setSegmentType('custom');
        setSubmitting(false);
        props.onCreated(created);
        return;
      } else {
        const body: UpdateSegmentBody = {
          title: trimmedTitle,
          segmentType,
          description: description.trim(),
        };
        const updated = await api<SegmentDto>(
          `/events/${props.eventId}/segments/${props.segment.id}`,
          { method: 'PATCH', body },
        );
        setSubmitting(false);
        props.onUpdated(updated);
        return;
      }
    } catch (err) {
      setSubmitError(err instanceof ApiError ? err.message : 'Could not save.');
      setSubmitting(false);
    }
  }

  const isEdit = props.mode === 'edit';

  return (
    <motion.form
      onSubmit={onSubmit}
      initial={{ opacity: 0, y: 6 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.2, ease: [0.2, 0, 0, 1] }}
      className="rounded-md border-2 border-accent/40 bg-accent/5 p-6"
    >
      <div className="mb-4 flex items-baseline justify-between">
        <h3 className="font-sans text-lg font-bold text-ink">
          {isEdit ? 'Edit segment' : 'Add a segment'}
        </h3>
        <button
          type="button"
          onClick={props.onCancel}
          disabled={submitting}
          className="rounded-full p-1 text-ink-muted transition-colors hover:bg-bg-soft hover:text-ink disabled:opacity-50"
          aria-label="Cancel"
        >
          <X className="h-4 w-4" />
        </button>
      </div>

      <FormErrorBanner>{submitError}</FormErrorBanner>

      <div>
        <Label htmlFor="seg-title">Name</Label>
        <Input
          id="seg-title"
          autoFocus
          placeholder="e.g. Catering"
          maxLength={120}
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          invalid={!!titleError}
        />
        <FormError>{titleError}</FormError>
      </div>

      <div className="mt-4">
        <Label>Type</Label>
        <Segmented
          ariaLabel="Segment type"
          value={segmentType}
          onChange={setSegmentType}
          options={KNOWN_TYPES}
        />
        <p className="mt-2 font-sans text-sm text-ink-muted">
          The type drives the card icon. Pick the closest match — "Custom" gets a generic icon.
        </p>
      </div>

      <div className="mt-4">
        <Label htmlFor="seg-desc">Description (optional)</Label>
        <Textarea
          id="seg-desc"
          placeholder="What members should know about this decision."
          rows={2}
          maxLength={1000}
          value={description}
          onChange={(e) => setDescription(e.target.value)}
        />
      </div>

      <div className="mt-5 flex justify-end gap-2">
        <Button type="button" variant="ghost" onClick={props.onCancel} disabled={submitting}>
          Cancel
        </Button>
        <Button type="submit" loading={submitting}>
          {isEdit ? 'Save changes' : (
            <>
              <Plus className="h-4 w-4" /> Add segment
            </>
          )}
        </Button>
      </div>
    </motion.form>
  );
}
