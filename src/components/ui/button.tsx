'use client';

import * as React from 'react';
import { Slot, Slottable } from '@radix-ui/react-slot';
import { cva, type VariantProps } from 'class-variance-authority';
import { cn } from '@/lib/cn';

const buttonVariants = cva(
  'inline-flex items-center justify-center gap-2 whitespace-nowrap rounded font-sans font-medium ' +
    'transition-all duration-base ease-standard ' +
    'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2 ' +
    'disabled:pointer-events-none disabled:opacity-50',
  {
    variants: {
      variant: {
        // Saffron is light — pair with aubergine ink for accessible contrast.
        primary:
          'bg-accent text-ink shadow-sm hover:bg-accent-hover hover:shadow-md active:translate-y-px',
        secondary:
          'bg-bg-soft text-ink border border-rule hover:bg-bg-raised hover:border-ink-faint active:translate-y-px',
        ghost: 'bg-transparent text-ink hover:bg-bg-soft',
        link: 'bg-transparent text-link underline-offset-4 hover:underline hover:text-accent p-0 h-auto',
        // Danger is deep red — parchment text reads cleanly here.
        danger:
          'bg-danger text-bg shadow-sm hover:opacity-90 active:translate-y-px',
      },
      size: {
        sm: 'h-9 px-3 text-sm',
        md: 'h-11 px-5 text-md',
        lg: 'h-12 px-7 text-md',
      },
      fullWidth: { true: 'w-full' },
    },
    defaultVariants: {
      variant: 'primary',
      size: 'md',
    },
  },
);

export interface ButtonProps
  extends React.ButtonHTMLAttributes<HTMLButtonElement>,
    VariantProps<typeof buttonVariants> {
  asChild?: boolean;
  loading?: boolean;
}

export const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  ({ className, variant, size, fullWidth, asChild, loading, disabled, children, ...props }, ref) => {
    const Comp = asChild ? Slot : 'button';
    return (
      <Comp
        ref={ref}
        className={cn(buttonVariants({ variant, size, fullWidth }), className)}
        disabled={disabled || loading}
        {...props}
      >
        {loading && (
          <span
            aria-hidden
            className="inline-block h-4 w-4 animate-spin rounded-full border-2 border-current border-r-transparent"
          />
        )}
        <Slottable>{children}</Slottable>
      </Comp>
    );
  },
);
Button.displayName = 'Button';
