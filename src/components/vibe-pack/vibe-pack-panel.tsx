'use client';

import { useState } from 'react';
import { Sparkles, Sparkle } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';

import { api, ApiError } from '@/lib/api-client';
import type { BrandDto, EventDto } from '@/lib/api-types';
import { Button } from '@/components/ui/button';
import { useToast } from '@/components/toast-provider';

interface VibePackResponse {
  themeName: string;
  palette: string[];
  decorations: string[];
  music: string[];
  emoji: string;
  costCents: number;
  brandApplied: boolean;
}

interface Props {
  event: EventDto;
  /** Brand-editor passes this to re-fetch + re-render itself when the palette changes. */
  onBrandApplied?: (next: Partial<BrandDto>) => void;
}

/**
 * Phase 6·D — vibe pack add-on UI. Mounts as a sibling of the BrandEditor on
 * the invitees page. Tier-gated three states:
 *
 *   1. add-on not owned  → quiet upsell card pointing at the add-ons surface
 *   2. add-on owned + not yet used → "Generate vibe" CTA
 *   3. add-on owned + already used → "Already generated — re-purchase to re-roll"
 *
 * The "already used" state is detected via the 409 the api returns on second
 * call. We don't pre-query usage on mount because it'd cost a round-trip for
 * the (more common) "owned but not yet used" case — we just let the first
 * click discover the state.
 */
export function VibePackPanel({ event, onBrandApplied }: Props) {
  const { toast } = useToast();
  const f = event.features as { ai?: { vibePack?: boolean } };
  const owned = f?.ai?.vibePack === true;

  const [generating, setGenerating] = useState(false);
  const [result, setResult] = useState<VibePackResponse | null>(null);
  const [alreadyUsed, setAlreadyUsed] = useState(false);

  async function go() {
    setGenerating(true);
    try {
      const res = await api<VibePackResponse>(`/events/${event.id}/vibe-pack`, {
        method: 'POST',
      });
      setResult(res);
      toast.success(
        `${res.emoji} ${res.themeName}`,
        res.brandApplied ? 'Theme colors applied to your brand.' : undefined,
      );
      // Tell the brand editor — it'll re-fetch to reflect the new colors.
      if (res.brandApplied && res.palette.length >= 3) {
        onBrandApplied?.({
          color: res.palette[0],
          accentColor: res.palette[1],
          textColor: res.palette[2],
        });
      }
    } catch (err) {
      if (err instanceof ApiError && err.status === 409) {
        setAlreadyUsed(true);
        toast.info(
          'Vibe already generated',
          'Purchase the add-on again to re-roll.',
        );
      } else if (err instanceof ApiError && err.status === 429) {
        toast.warning('Slow down', err.message);
      } else {
        toast.error("Couldn't generate vibe", err instanceof ApiError ? err.message : 'Unknown error');
      }
    } finally {
      setGenerating(false);
    }
  }

  // ── State 1: add-on not owned — quiet upsell. ───────────────────────
  if (!owned) {
    return (
      <section className="rounded-md border border-rule bg-bg-soft p-4">
        <h3 className="inline-flex items-center gap-2 font-sans text-md font-bold text-ink">
          <Sparkles className="h-4 w-4 text-ink-muted" /> AI vibe pack
        </h3>
        <p className="mt-1 font-sans text-sm text-ink-muted">
          A one-shot AI mood-board — palette, decoration ideas, music, an emoji
          theme. ₦1,500 from the add-ons store. Auto-applies the palette to
          your brand.
        </p>
      </section>
    );
  }

  // ── State 2/3: owned (used or unused). ──────────────────────────────
  return (
    <section className="rounded-md border border-rule bg-bg p-5">
      <header className="flex flex-wrap items-baseline justify-between gap-3">
        <div className="min-w-0">
          <h3 className="inline-flex items-center gap-2 font-sans text-md font-bold text-ink">
            <Sparkle className="h-4 w-4 text-accent-ink" /> AI vibe pack
          </h3>
          <p className="mt-1 font-sans text-sm text-ink-muted">
            One-shot mood board. Theme colors auto-write to your brand.
          </p>
        </div>
        {!result && !alreadyUsed && (
          <Button type="button" size="sm" onClick={go} loading={generating}>
            <Sparkles className="h-4 w-4" /> Generate vibe
          </Button>
        )}
        {alreadyUsed && (
          <span className="font-sans text-xs text-ink-muted">
            Already generated — buy the add-on again to re-roll.
          </span>
        )}
      </header>

      <AnimatePresence initial={false}>
        {result && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: 'auto', opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: 0.24, ease: [0.2, 0, 0, 1] }}
            className="overflow-hidden"
          >
            <div className="mt-4 space-y-4">
              <div className="flex items-center gap-3">
                <span className="text-3xl leading-none">{result.emoji}</span>
                <div>
                  <p className="font-serif text-lg text-ink">{result.themeName}</p>
                  <p className="font-sans text-xs text-ink-muted">
                    ≈ {result.costCents}¢
                  </p>
                </div>
              </div>

              <div>
                <p className="font-sans text-xs font-semibold uppercase tracking-wider text-ink-muted">
                  Palette
                </p>
                <div className="mt-2 flex gap-2">
                  {result.palette.map((hex) => (
                    <div
                      key={hex}
                      className="flex flex-1 flex-col items-center rounded-md border border-rule p-2"
                    >
                      <div
                        className="h-10 w-full rounded-sm"
                        style={{ backgroundColor: hex }}
                      />
                      <code className="mt-1 font-mono text-xs text-ink-soft">{hex}</code>
                    </div>
                  ))}
                </div>
              </div>

              <Section title="Decoration ideas" items={result.decorations} />
              <Section title="Music" items={result.music} />
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </section>
  );
}

function Section({ title, items }: { title: string; items: string[] }) {
  if (items.length === 0) return null;
  return (
    <div>
      <p className="font-sans text-xs font-semibold uppercase tracking-wider text-ink-muted">
        {title}
      </p>
      <ul className="mt-2 space-y-1">
        {items.map((s, i) => (
          <li key={i} className="font-sans text-sm text-ink">
            • {s}
          </li>
        ))}
      </ul>
    </div>
  );
}
