import type { Config } from 'tailwindcss';
import { tokens } from './src/styles/tokens';

const config: Config = {
  content: ['./src/**/*.{ts,tsx,mdx}'],
  darkMode: 'class',
  theme: {
    extend: {
      colors: {
        ink: tokens.color.ink,
        bg: tokens.color.bg,
        rule: tokens.color.rule,
        accent: tokens.color.accent,
        link: tokens.color.link,
        success: tokens.color.success,
        warning: tokens.color.warning,
        danger: tokens.color.danger,
        terracotta: tokens.color.terracotta,
      },
      fontFamily: {
        // tokens are declared `as const`; Tailwind's fontFamily type wants
        // mutable `string[]`. Spread copies them into a plain array.
        serif: [...tokens.font.serif],
        sans: [...tokens.font.sans],
        mono: [...tokens.font.mono],
      },
      fontSize: tokens.fontSize,
      spacing: tokens.spacing,
      borderRadius: tokens.radius,
      boxShadow: tokens.shadow,
      transitionTimingFunction: {
        standard: tokens.motion.easing.standard,
        enter: tokens.motion.easing.enter,
        exit: tokens.motion.easing.exit,
      },
      transitionDuration: {
        fast: tokens.motion.duration.fast.replace('ms', ''),
        base: tokens.motion.duration.base.replace('ms', ''),
        slow: tokens.motion.duration.slow.replace('ms', ''),
      },
    },
  },
  plugins: [require('@tailwindcss/typography')],
};

export default config;
