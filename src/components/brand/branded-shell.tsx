'use client';

import type { CSSProperties, ReactNode } from 'react';
import type { BrandDto } from '@/lib/api-types';

/**
 * Public-page wrapper that applies an event brand. Sets `--brand-color`,
 * `--brand-accent`, and `--brand-text` as CSS vars on the page root so any
 * child component can pick them up. Optionally renders a hero cover image
 * + masthead logo above the content.
 *
 * Pass `brand=null` to fall back to EPDEMA's default chrome unchanged.
 */
interface Props {
  brand: BrandDto | null;
  children: ReactNode;
  /** Title to surface in the masthead beside the logo (the event title). */
  title?: string;
  /** Optional pill / subline (e.g. organizer name). */
  subline?: string;
}

export function BrandedShell({ brand, children, title, subline }: Props) {
  if (!brand) {
    // No brand → just pass children through. Caller decides what wrapper to use.
    return <>{children}</>;
  }

  // CSS custom-property bag. We only set the var when the brand provides
  // a value, so falling back to the default palette stays automatic.
  const style: CSSProperties = {
    ...(brand.color && { ['--brand-color' as never]: brand.color }),
    ...(brand.accentColor && { ['--brand-accent' as never]: brand.accentColor }),
    ...(brand.textColor && { ['--brand-text' as never]: brand.textColor }),
  };

  return (
    <div className="branded" style={style}>
      <BrandHero
        coverUrl={brand.coverImageUrl}
        logoUrl={brand.logoUrl}
        color={brand.color}
        textColor={brand.textColor}
        title={title}
        subline={subline}
      />
      {children}
    </div>
  );
}

/**
 * Hero band. Renders only if there's something brand-worthy to show — a cover
 * image, a primary color, or a logo. Otherwise it's invisible so the regular
 * page header below still leads.
 */
function BrandHero({
  coverUrl,
  logoUrl,
  color,
  textColor,
  title,
  subline,
}: {
  coverUrl: string | null;
  logoUrl: string | null;
  color: string | null;
  textColor: string | null;
  title?: string;
  subline?: string;
}) {
  const hasAnything = coverUrl || logoUrl || color;
  if (!hasAnything) return null;

  return (
    <div
      className="relative w-full overflow-hidden"
      style={{
        backgroundColor: color ?? undefined,
        backgroundImage: coverUrl ? `url(${coverUrl})` : undefined,
        backgroundSize: 'cover',
        backgroundPosition: 'center',
        minHeight: coverUrl ? '240px' : '120px',
      }}
    >
      {/* Subtle gradient overlay so the logo + title stay readable on top of
          any cover photo. Skipped when there's no cover. */}
      {coverUrl && (
        <div
          aria-hidden
          className="absolute inset-0"
          style={{
            background:
              'linear-gradient(180deg, rgba(0,0,0,0.05) 0%, rgba(0,0,0,0.35) 100%)',
          }}
        />
      )}

      <div className="container-page relative flex h-full min-h-[120px] items-end gap-4 py-6 sm:py-8">
        {logoUrl && (
          <img
            src={logoUrl}
            alt=""
            className="h-16 w-16 shrink-0 rounded-md border border-white/30 bg-white object-contain shadow-md sm:h-20 sm:w-20"
          />
        )}
        {(title || subline) && (
          <div
            className="min-w-0"
            style={{ color: coverUrl ? '#ffffff' : textColor ?? undefined }}
          >
            {title && (
              <p className="truncate font-sans text-lg font-bold leading-tight sm:text-2xl">
                {title}
              </p>
            )}
            {subline && (
              <p className="mt-0.5 font-sans text-sm opacity-80">{subline}</p>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
