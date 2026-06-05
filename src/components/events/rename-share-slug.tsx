'use client';

import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Check, Pencil, X } from 'lucide-react';

import { api, ApiError } from '@/lib/api-client';
import type { EventDto } from '@/lib/api-types';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { FormErrorBanner } from '@/components/ui/form-error';

interface RenameShareSlugProps {
  event: EventDto;
  /** Called with the fresh event after a successful rename. */
  onRenamed: (event: EventDto) => void;
}

/**
 * Same validation rules as the backend DTO. Kept in sync manually until the
 * Phase 5.5 OpenAPI codegen replaces this.
 */
const SLUG_REGEX = /^[a-z0-9](?:[a-z0-9]|-(?!-))*[a-z0-9]$/;
const MAX_LEN = 64;
const MIN_LEN = 3;

/**
 * Inline "rename slug" affordance. Tier-gated client-side (the backend
 * enforces too) so non-Occasion+ users see a quiet upgrade hint instead.
 */
export function RenameShareSlug({ event, onRenamed }: RenameShareSlugProps) {
  const [editing, setEditing] = useState(false);
  const [value, setValue] = useState(event.shareSlug ?? '');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const features = event.features as
    | { sharing?: { customSlug?: boolean } }
    | undefined;
  const canRename = features?.sharing?.customSlug === true;

  if (!event.shareSlug) return null; // not published yet — no slug to rename

  if (!canRename) {
    return (
      <p className="font-sans text-xs text-ink-muted">
        Tip: upgrade to <strong>Occasion</strong> to rename the share link to something memorable
        (e.g. <code className="rounded bg-bg-soft px-1 font-mono">/share/tundes-30th</code>).
      </p>
    );
  }

  function start() {
    setValue(event.shareSlug ?? '');
    setError(null);
    setEditing(true);
  }

  function cancel() {
    setError(null);
    setEditing(false);
  }

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);

    const next = value.trim().toLowerCase();
    if (next === event.shareSlug) {
      setEditing(false);
      return;
    }
    if (next.length < MIN_LEN || next.length > MAX_LEN) {
      setError(`Must be ${MIN_LEN}–${MAX_LEN} characters.`);
      return;
    }
    if (!SLUG_REGEX.test(next)) {
      setError(
        'Lowercase letters, digits, and single hyphens only — no leading, trailing, or doubled hyphens.',
      );
      return;
    }

    setSubmitting(true);
    try {
      const updated = await api<EventDto>(`/events/${event.id}/share-slug`, {
        method: 'PATCH',
        body: { slug: next },
      });
      onRenamed(updated);
      setEditing(false);
    } catch (err) {
      // Backend returns 409 for reserved + taken — surface the message inline.
      setError(err instanceof ApiError ? err.message : 'Could not rename slug.');
    } finally {
      setSubmitting(false);
    }
  }

  if (!editing) {
    return (
      <button
        type="button"
        onClick={start}
        className="link inline-flex items-center gap-1 font-sans text-xs"
        aria-label="Rename share slug"
      >
        <Pencil className="h-3 w-3" /> Rename slug
      </button>
    );
  }

  const origin = typeof window !== 'undefined' ? window.location.origin : '';

  return (
    <motion.form
      onSubmit={submit}
      initial={{ opacity: 0, y: 4 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.18, ease: [0.2, 0, 0, 1] }}
      className="w-full rounded-md border border-rule bg-bg p-4"
    >
      <label
        htmlFor="rename-slug"
        className="block font-sans text-xs font-semibold uppercase tracking-wide text-ink-muted"
      >
        Custom share slug
      </label>

      <div className="mt-2 flex flex-wrap items-stretch gap-2">
        <span className="inline-flex items-center rounded border border-rule bg-bg-soft px-3 font-mono text-sm text-ink-muted">
          {origin}/share/
        </span>
        <Input
          id="rename-slug"
          autoFocus
          value={value}
          onChange={(e) => setValue(e.target.value)}
          maxLength={MAX_LEN}
          spellCheck={false}
          autoCapitalize="none"
          autoCorrect="off"
          placeholder="tundes-30th"
          className="font-mono"
        />
        <Button type="submit" size="sm" loading={submitting}>
          <Check className="h-4 w-4" /> Save
        </Button>
        <Button type="button" variant="ghost" size="sm" onClick={cancel} disabled={submitting}>
          <X className="h-4 w-4" /> Cancel
        </Button>
      </div>

      <AnimatePresence>
        {error && (
          <motion.div
            key="err"
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: 'auto' }}
            exit={{ opacity: 0, height: 0 }}
            className="mt-3 overflow-hidden"
          >
            <FormErrorBanner>{error}</FormErrorBanner>
          </motion.div>
        )}
      </AnimatePresence>

      <p className="mt-3 font-sans text-xs text-ink-muted">
        Lowercase letters, digits, single hyphens. 3–64 characters. The old link keeps working
        until someone else claims it — change it once and stick with it if you can.
      </p>
    </motion.form>
  );
}
