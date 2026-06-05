/**
 * EPDEMA design tokens.
 *
 * Single source of truth for visual language. Consumed by:
 *   - tailwind.config.ts (web)
 *   - mobile/lib/theme/tokens.dart (mirrored manually; see D-017)
 *
 * Naming follows a {category}-{scale} pattern. Scales are perceptual (50→950
 * for color, xs→4xl for type), not arbitrary integers.
 *
 * Palette: "Convergence" — deep aubergine ink on warm parchment, with a
 * saffron-gold accent that marks the moment a decision settles. Terracotta is
 * a rare second accent reserved for destructive / alarm states.
 *
 * Brand mapping:
 *   Aubergine  — gravity, deliberation, the seriousness of deciding
 *   Saffron    — the spark of the settled idea; what "decided" feels like
 *   Parchment  — calm space for thinking, NG/West-African cream warmth
 */

export const tokens = {
  color: {
    // Ink (text) — deep aubergine, almost-black with violet undertones
    ink: {
      DEFAULT: '#1F1230',
      soft:    '#4A3D5B',
      muted:   '#877A91',
      faint:   '#B0A5B8',
    },

    // Surface — warm parchment
    bg: {
      DEFAULT: '#FAF7F2',
      soft:    '#F2EDE3',
      raised:  '#FBF7EE',
      code:    '#EFE9DC',
    },

    rule: '#E5DED1',

    // Primary accent — saffron gold (the "decided" moment)
    accent: {
      DEFAULT: '#E8A93D',
      soft:    '#F5DFA9',
      ink:     '#6B4A0E',
      hover:   '#D49423',
    },

    // Links — saffron-ink for legibility on parchment
    link: {
      DEFAULT: '#8A5A0F',
      hover:   '#E8A93D',
    },

    // Semantic states
    success: { DEFAULT: '#4A7D5B', soft: '#DEE9DF', ink: '#1F3F2A' },
    warning: { DEFAULT: '#B07A1F', soft: '#F2E5C4', ink: '#5A3D0F' },
    danger:  { DEFAULT: '#A53A2E', soft: '#F3D9D2', ink: '#5A1F18' },

    // Terracotta — secondary accent, used sparingly for alarms / destructive CTAs.
    // Shares hex with danger.DEFAULT by design — they're the same family.
    terracotta: {
      DEFAULT: '#C7553A',
      soft:    '#F3D9D2',
      ink:     '#5A1F18',
    },
  },

  font: {
    serif: ['Source Serif Pro', 'Source Serif 4', 'Charter', 'Georgia', 'serif'],
    sans:  ['Inter', 'Segoe UI', 'system-ui', '-apple-system', 'sans-serif'],
    mono:  ['JetBrains Mono', 'SF Mono', 'Menlo', 'Consolas', 'monospace'],
  },

  // Type scale (px). Body sets line-height in CSS reset.
  fontSize: {
    xs:   '12px',
    sm:   '13px',
    base: '15px',
    md:   '17px',
    lg:   '19px',
    xl:   '21px',
    '2xl':'24px',
    '3xl':'28px',
    '4xl':'32px',
    '5xl':'44px',
    '6xl':'56px',
  },

  // Spacing — multiples of 4px, with intermediate halves for tight UI
  spacing: {
    0:  '0',
    1:  '4px',
    2:  '8px',
    3:  '12px',
    4:  '16px',
    5:  '20px',
    6:  '24px',
    8:  '32px',
    10: '40px',
    12: '48px',
    16: '64px',
    20: '80px',
    24: '96px',
  },

  radius: {
    none: '0',
    sm:   '3px',
    DEFAULT: '6px',
    md:   '8px',
    lg:   '12px',
    xl:   '20px',
    full: '9999px',
  },

  shadow: {
    sm:    '0 1px 2px rgba(26, 26, 26, 0.04)',
    DEFAULT: '0 2px 6px rgba(26, 26, 26, 0.06)',
    md:    '0 4px 14px rgba(184, 92, 44, 0.08)',
    lg:    '0 8px 28px rgba(26, 26, 26, 0.10)',
    focus: '0 0 0 3px rgba(184, 92, 44, 0.20)',
  },

  // Motion — keep transitions short and easings natural.
  // All UI motion should respect prefers-reduced-motion.
  motion: {
    duration: {
      fast:   '120ms',
      base:   '180ms',
      slow:   '280ms',
    },
    easing: {
      standard: 'cubic-bezier(0.2, 0, 0, 1)',
      enter:    'cubic-bezier(0, 0, 0, 1)',
      exit:     'cubic-bezier(0.4, 0, 1, 1)',
    },
  },
} as const;

export type Tokens = typeof tokens;
