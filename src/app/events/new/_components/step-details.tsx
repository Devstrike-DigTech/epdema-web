'use client';

import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { ArrowRight } from 'lucide-react';

import type { EventType } from '@/lib/api-types';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Segmented } from '@/components/ui/segmented';
import { Button } from '@/components/ui/button';
import { FormError } from '@/components/ui/form-error';
import { CopilotPanel } from '@/components/copilot/copilot-panel';

const EVENT_TYPES: { value: EventType; label: string }[] = [
  { value: 'wedding', label: 'Wedding' },
  { value: 'birthday', label: 'Birthday' },
  { value: 'offsite', label: 'Offsite' },
  { value: 'hangout', label: 'Hangout' },
  { value: 'conference', label: 'Conference' },
  { value: 'reunion', label: 'Reunion' },
  { value: 'fundraiser', label: 'Fundraiser' },
  { value: 'other', label: 'Other' },
];

const Schema = z.object({
  title: z.string().min(1, 'Give it a name').max(120),
  eventType: z.string().min(1, 'Pick a type') as z.ZodType<EventType>,
  scheduledDate: z.string().optional().nullable(),
  description: z.string().max(2000).optional().nullable(),
});

export interface DetailsInput {
  title: string;
  eventType: EventType;
  scheduledDate: string | null;
  description: string | null;
}

export interface CopilotSuggestion {
  segmentType: string;
  title: string;
  description: string;
}

interface StepDetailsProps {
  initial: DetailsInput;
  onNext: (values: DetailsInput) => void;
  /**
   * Phase 6·C — fired when the copilot accepts a draft. The wizard root
   * stashes the suggested segments and creates them after the event commits.
   */
  onCopilotSegments?: (segments: CopilotSuggestion[]) => void;
}

export function StepDetails({ initial, onNext, onCopilotSegments }: StepDetailsProps) {
  const {
    register,
    handleSubmit,
    watch,
    setValue,
    formState: { errors },
  } = useForm<DetailsInput>({
    resolver: zodResolver(Schema),
    defaultValues: initial,
  });

  const selectedType = watch('eventType');

  return (
    <form onSubmit={handleSubmit(onNext)} className="space-y-7" noValidate>
      <CopilotPanel
        onDraftAccepted={(d) => {
          setValue('title', d.title, { shouldDirty: true, shouldValidate: true });
          setValue('eventType', d.eventType, { shouldDirty: true, shouldValidate: true });
          setValue('scheduledDate', d.scheduledDate ?? '', { shouldDirty: true });
          setValue('description', d.description ?? '', { shouldDirty: true });
          onCopilotSegments?.(d.suggestedSegments);
        }}
      />
      <div>
        <Label htmlFor="title">Event name</Label>
        <Input
          id="title"
          placeholder="Tunde & Bola's wedding"
          autoFocus
          invalid={!!errors.title}
          {...register('title')}
        />
        <FormError>{errors.title?.message}</FormError>
      </div>

      <div>
        <Label>What kind of event is this?</Label>
        <Segmented
          ariaLabel="Event type"
          value={selectedType}
          onChange={(v) => setValue('eventType', v, { shouldValidate: true, shouldDirty: true })}
          options={EVENT_TYPES}
        />
        <FormError>{errors.eventType?.message}</FormError>
      </div>

      <div>
        <Label htmlFor="scheduledDate">Provisional date (optional)</Label>
        <Input
          id="scheduledDate"
          type="date"
          {...register('scheduledDate')}
        />
        <p className="mt-2 font-sans text-sm text-ink-muted">
          You'll lock the real date during planning. This is just a guess so the system can
          suggest things like holiday conflicts.
        </p>
      </div>

      <div>
        <Label htmlFor="description">A short description (optional)</Label>
        <Textarea
          id="description"
          placeholder="Brief context — who's involved, what vibe, anything you want planning members to know upfront."
          rows={3}
          {...register('description')}
        />
      </div>

      <div className="flex justify-end pt-2">
        <Button type="submit" size="lg">
          Continue <ArrowRight className="h-4 w-4" />
        </Button>
      </div>
    </form>
  );
}
