'use client';

import * as React from 'react';
import { cn } from '@/lib/cn';

export interface TextareaProps extends React.TextareaHTMLAttributes<HTMLTextAreaElement> {
  invalid?: boolean;
}

export const Textarea = React.forwardRef<HTMLTextAreaElement, TextareaProps>(
  ({ className, invalid, rows = 4, ...props }, ref) => (
    <textarea
      ref={ref}
      rows={rows}
      className={cn(
        'w-full resize-y rounded border border-rule bg-bg px-4 py-3 font-sans text-md text-ink',
        'placeholder:text-ink-faint transition-colors duration-base',
        'focus:border-accent focus:outline-none focus:ring-2 focus:ring-accent/30',
        invalid && 'border-danger focus:border-danger focus:ring-danger/20',
        className,
      )}
      aria-invalid={invalid || undefined}
      {...props}
    />
  ),
);
Textarea.displayName = 'Textarea';
