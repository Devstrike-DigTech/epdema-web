'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Image as ImageIcon, Palette, Trash2, Upload, X } from 'lucide-react';

import { api, ApiError, apiUpload } from '@/lib/api-client';
import type { BrandDto, EventDto, UpdateBrandBody } from '@/lib/api-types';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { useDialog } from '@/components/dialog-provider';
import { useToast } from '@/components/toast-provider';

interface Props {
  event: EventDto;
  onSaved?: (next: BrandDto) => void;
}

const EMPTY_BRAND: BrandDto = {
  color: null,
  accentColor: null,
  textColor: null,
  logoUrl: null,
  coverImageUrl: null,
};

/**
 * Tier-gated branding editor for the event settings page. Three states:
 *
 *  - Tier below Production → quiet upgrade card, no editor.
 *  - Production+ with nothing configured → full editor with empty inputs.
 *  - Production+ already branded → full editor pre-filled.
 *
 * Saves are split:
 *   - Colors via `PUT /events/:id/brand` (single request after debounce)
 *   - Logo/cover via `POST /events/:id/brand/{logo|cover}` (immediate, multipart)
 */
export function BrandEditor({ event, onSaved }: Props) {
  const { confirm } = useDialog();
  const { toast } = useToast();
  const features = event.features as { branding?: { customSharePage?: boolean } };
  const allowed = features?.branding?.customSharePage === true;

  const [brand, setBrand] = useState<BrandDto>(EMPTY_BRAND);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState<'logo' | 'cover' | null>(null);

  // Track unsaved color edits separately so the Save button knows when to enable.
  const [colorDraft, setColorDraft] = useState<UpdateBrandBody>({});
  const dirty =
    colorDraft.color !== undefined ||
    colorDraft.accentColor !== undefined ||
    colorDraft.textColor !== undefined;

  const fetchBrand = useCallback(async () => {
    try {
      const res = await api<BrandDto>(`/events/${event.id}/brand`);
      setBrand(res);
    } catch (err) {
      toast.error(
        'Could not load brand',
        err instanceof ApiError ? err.message : undefined,
      );
    } finally {
      setLoading(false);
    }
  }, [event.id, toast]);

  useEffect(() => {
    void fetchBrand();
  }, [fetchBrand]);

  // ── Upsell card for sub-Production tiers ──────────────────────────────

  if (!allowed) {
    return (
      <section className="rounded-md border border-rule bg-bg-soft p-5">
        <h3 className="inline-flex items-center gap-2 font-sans text-md font-bold text-ink">
          <Palette className="h-4 w-4 text-ink-muted" /> Custom branding
        </h3>
        <p className="mt-1 font-sans text-sm text-ink-muted">
          Upload your logo and pick colors that match your event identity. The branded
          look applies to the share page and every RSVP invitation.
        </p>
        <p className="mt-3 font-sans text-sm text-ink">
          Available on the <strong>Production</strong> tier and above.
        </p>
      </section>
    );
  }

  // ── Editor (Production+) ──────────────────────────────────────────────

  async function saveColors() {
    if (!dirty) return;
    setSaving(true);
    try {
      const next = await api<BrandDto>(`/events/${event.id}/brand`, {
        method: 'PUT',
        body: colorDraft,
      });
      setBrand(next);
      setColorDraft({});
      onSaved?.(next);
      toast.success('Brand colors saved');
    } catch (err) {
      toast.error(
        'Could not save colors',
        err instanceof ApiError ? err.message : undefined,
      );
    } finally {
      setSaving(false);
    }
  }

  async function handleFile(kind: 'logo' | 'cover', file: File) {
    setUploading(kind);
    try {
      const form = new FormData();
      form.append('file', file);
      const next = await apiUpload<BrandDto>(
        `/events/${event.id}/brand/${kind}`,
        form,
      );
      setBrand(next);
      onSaved?.(next);
      toast.success(`${kind === 'logo' ? 'Logo' : 'Cover image'} updated`);
    } catch (err) {
      toast.error(
        `Could not upload ${kind}`,
        err instanceof ApiError ? err.message : undefined,
      );
    } finally {
      setUploading(null);
    }
  }

  async function handleRemove(kind: 'logo' | 'cover') {
    const ok = await confirm({
      kind: 'destructive',
      title: `Remove ${kind}?`,
      description: 'The asset will be deleted permanently from storage.',
      confirmLabel: 'Remove',
      cancelLabel: 'Keep',
    });
    if (!ok) return;
    setUploading(kind);
    try {
      const next = await api<BrandDto>(`/events/${event.id}/brand/${kind}`, {
        method: 'DELETE',
      });
      setBrand(next);
      onSaved?.(next);
      toast.success(`${kind === 'logo' ? 'Logo' : 'Cover image'} removed`);
    } catch (err) {
      toast.error(
        `Could not remove ${kind}`,
        err instanceof ApiError ? err.message : undefined,
      );
    } finally {
      setUploading(null);
    }
  }

  if (loading) {
    return (
      <section className="rounded-md border border-rule bg-bg p-5">
        <div className="h-5 w-32 animate-pulse rounded bg-bg-soft" />
        <div className="mt-3 h-4 w-64 animate-pulse rounded bg-bg-soft" />
      </section>
    );
  }

  const currentColor = colorDraft.color ?? brand.color;
  const currentAccent = colorDraft.accentColor ?? brand.accentColor;
  const currentText = colorDraft.textColor ?? brand.textColor;

  return (
    <section className="rounded-md border border-rule bg-bg p-5">
      <header className="mb-4 flex items-baseline justify-between gap-3">
        <div>
          <h3 className="inline-flex items-center gap-2 font-sans text-md font-bold text-ink">
            <Palette className="h-4 w-4 text-accent-ink" /> Custom branding
          </h3>
          <p className="mt-1 font-sans text-sm text-ink-muted">
            Applied to your public share page and RSVP invitations.
          </p>
        </div>
      </header>

      {/* Errors now surface as toasts via useToast(). The brand-editor
          AnimatePresence error block (FormErrorBanner) retired in 5.7·A. */}

      {/* Colors */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <ColorField
          label="Primary"
          help="Used for the masthead, buttons, accents."
          value={currentColor}
          onChange={(v) => setColorDraft((d) => ({ ...d, color: v }))}
        />
        <ColorField
          label="Accent"
          help="For highlights, links, RSVP CTA."
          value={currentAccent}
          onChange={(v) => setColorDraft((d) => ({ ...d, accentColor: v }))}
        />
        <ColorField
          label="Text"
          help="Body text on top of the primary."
          value={currentText}
          onChange={(v) => setColorDraft((d) => ({ ...d, textColor: v }))}
        />
      </div>

      <div className="mt-4 flex items-center justify-end gap-2">
        {dirty && (
          <Button variant="ghost" size="sm" onClick={() => setColorDraft({})}>
            Discard
          </Button>
        )}
        <Button size="sm" onClick={saveColors} disabled={!dirty} loading={saving}>
          Save colors
        </Button>
      </div>

      <hr className="my-6 border-rule" />

      {/* Logo + Cover uploaders */}
      <div className="grid grid-cols-1 gap-6 sm:grid-cols-2">
        <AssetUploader
          label="Logo"
          help="PNG, JPEG, WebP, or SVG. Max 2 MB."
          accept="image/png,image/jpeg,image/webp,image/svg+xml"
          url={brand.logoUrl}
          uploading={uploading === 'logo'}
          previewAspect="square"
          onPick={(file) => handleFile('logo', file)}
          onRemove={() => handleRemove('logo')}
        />
        <AssetUploader
          label="Cover image"
          help="PNG, JPEG, or WebP. Max 6 MB. Wide is best — used as hero on share page."
          accept="image/png,image/jpeg,image/webp"
          url={brand.coverImageUrl}
          uploading={uploading === 'cover'}
          previewAspect="wide"
          onPick={(file) => handleFile('cover', file)}
          onRemove={() => handleRemove('cover')}
        />
      </div>

      {/* Live preview */}
      <hr className="my-6 border-rule" />
      <BrandPreview
        color={currentColor}
        accentColor={currentAccent}
        textColor={currentText}
        logoUrl={brand.logoUrl}
        coverImageUrl={brand.coverImageUrl}
        title={event.title}
      />
    </section>
  );
}

// ── Sub-components ──────────────────────────────────────────────────────

function ColorField({
  label,
  help,
  value,
  onChange,
}: {
  label: string;
  help: string;
  value: string | null;
  onChange: (next: string | null) => void;
}) {
  const id = `color-${label.toLowerCase()}`;
  const display = value ?? '';

  return (
    <div>
      <Label htmlFor={id}>{label}</Label>
      <div className="mt-1 flex items-center gap-2">
        <input
          type="color"
          id={`${id}-picker`}
          aria-label={`${label} color picker`}
          value={display || '#ffffff'}
          onChange={(e) => onChange(e.target.value.toUpperCase())}
          className="h-9 w-9 cursor-pointer rounded border border-rule bg-bg p-0"
        />
        <Input
          id={id}
          placeholder="#RRGGBB"
          value={display}
          onChange={(e) => {
            const v = e.target.value.trim();
            onChange(v === '' ? null : v.toUpperCase());
          }}
          className="font-mono"
        />
        {value && (
          <button
            type="button"
            onClick={() => onChange(null)}
            aria-label={`Clear ${label}`}
            className="rounded p-1 text-ink-muted hover:bg-bg-soft hover:text-ink"
          >
            <X className="h-4 w-4" />
          </button>
        )}
      </div>
      <p className="mt-1 font-sans text-xs text-ink-muted">{help}</p>
    </div>
  );
}

function AssetUploader({
  label,
  help,
  accept,
  url,
  uploading,
  previewAspect,
  onPick,
  onRemove,
}: {
  label: string;
  help: string;
  accept: string;
  url: string | null;
  uploading: boolean;
  previewAspect: 'square' | 'wide';
  onPick: (file: File) => void;
  onRemove: () => void;
}) {
  const inputRef = useRef<HTMLInputElement>(null);
  const aspectClass = previewAspect === 'square' ? 'aspect-square' : 'aspect-[3/1]';

  return (
    <div>
      <Label>{label}</Label>
      <p className="mt-1 font-sans text-xs text-ink-muted">{help}</p>

      <div
        className={`mt-2 ${aspectClass} relative w-full overflow-hidden rounded-md border border-rule bg-bg-soft`}
      >
        {url ? (
          <img
            src={url}
            alt={label}
            className="h-full w-full object-cover"
          />
        ) : (
          <div className="flex h-full w-full items-center justify-center font-sans text-sm text-ink-muted">
            <ImageIcon className="mr-2 h-4 w-4" /> No {label.toLowerCase()} yet
          </div>
        )}
        {uploading && (
          <div className="absolute inset-0 flex items-center justify-center bg-bg/70 backdrop-blur-sm">
            <div className="h-6 w-6 animate-spin rounded-full border-2 border-accent-ink border-t-transparent" />
          </div>
        )}
      </div>

      <div className="mt-2 flex gap-2">
        <input
          ref={inputRef}
          type="file"
          accept={accept}
          className="hidden"
          onChange={(e) => {
            const file = e.target.files?.[0];
            if (file) onPick(file);
            // reset so picking the same filename again still fires onChange
            e.target.value = '';
          }}
        />
        <Button
          variant="secondary"
          size="sm"
          onClick={() => inputRef.current?.click()}
          disabled={uploading}
        >
          <Upload className="h-4 w-4" /> {url ? 'Replace' : 'Upload'}
        </Button>
        {url && (
          <Button
            variant="ghost"
            size="sm"
            onClick={onRemove}
            disabled={uploading}
          >
            <Trash2 className="h-4 w-4" /> Remove
          </Button>
        )}
      </div>
    </div>
  );
}

function BrandPreview({
  color,
  accentColor,
  textColor,
  logoUrl,
  coverImageUrl,
  title,
}: {
  color: string | null;
  accentColor: string | null;
  textColor: string | null;
  logoUrl: string | null;
  coverImageUrl: string | null;
  title: string;
}) {
  return (
    <div>
      <p className="mb-2 font-sans text-xs font-semibold uppercase tracking-wide text-ink-muted">
        Preview
      </p>
      <div className="overflow-hidden rounded-md border border-rule">
        <div
          className="relative h-24 w-full"
          style={{
            backgroundColor: color ?? 'var(--color-bg-soft)',
            backgroundImage: coverImageUrl ? `url(${coverImageUrl})` : undefined,
            backgroundSize: 'cover',
            backgroundPosition: 'center',
          }}
        >
          {logoUrl && (
            <img
              src={logoUrl}
              alt="Logo"
              className="absolute bottom-2 left-3 h-10 w-10 rounded-md border border-white/40 bg-white object-contain shadow-sm"
            />
          )}
        </div>
        <div
          className="px-4 py-3"
          style={{
            backgroundColor: color ?? undefined,
            color: textColor ?? undefined,
          }}
        >
          <p className="font-sans text-md font-bold">{title}</p>
          <button
            type="button"
            className="mt-2 inline-block rounded-full px-3 py-1 font-sans text-xs font-semibold"
            style={{
              backgroundColor: accentColor ?? 'var(--color-accent-ink)',
              color: textColor ?? '#ffffff',
            }}
          >
            RSVP
          </button>
        </div>
      </div>
    </div>
  );
}
