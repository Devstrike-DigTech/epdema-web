'use client';

import * as React from 'react';
import * as RadixToast from '@radix-ui/react-toast';
import { AlertCircle, AlertTriangle, CheckCircle2, Info, X, type LucideIcon } from 'lucide-react';

import { cn } from '@/lib/cn';

/**
 * Toast kinds — palette-aware. Maps to the `success`/`danger`/`warning`/
 * `accent` color tokens already in the design system so brand evolution
 * doesn't need to retouch toasts.
 */
export type ToastKind = 'success' | 'error' | 'warning' | 'info';

export interface ToastViewProps {
  kind?: ToastKind;
  title: React.ReactNode;
  description?: React.ReactNode;
  /** Auto-dismiss timeout in ms; undefined → sticky until user dismisses. */
  duration?: number;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

const KIND_META: Record<
  ToastKind,
  { icon: LucideIcon; container: string; iconColor: string }
> = {
  success: {
    icon: CheckCircle2,
    container: 'border-success/30 bg-success/5 text-success-ink',
    iconColor: 'text-success',
  },
  error: {
    icon: AlertCircle,
    container: 'border-danger/30 bg-danger/5 text-danger',
    iconColor: 'text-danger',
  },
  warning: {
    icon: AlertTriangle,
    container: 'border-warning/30 bg-warning/10 text-warning-ink',
    iconColor: 'text-warning-ink',
  },
  info: {
    icon: Info,
    container: 'border-accent/30 bg-accent/5 text-ink',
    iconColor: 'text-accent-ink',
  },
};

/**
 * Single toast surface. Driven by [Toaster] via [useToast] — callers rarely
 * touch this directly, but the styling lives here so a one-off "raw" toast
 * stays consistent with the imperative API.
 */
export function ToastView({
  kind = 'info',
  title,
  description,
  duration,
  open,
  onOpenChange,
}: ToastViewProps) {
  const { icon: Icon, container, iconColor } = KIND_META[kind];
  return (
    <RadixToast.Root
      open={open}
      onOpenChange={onOpenChange}
      duration={duration}
      className={cn(
        'flex items-start gap-3 rounded-md border px-4 py-3 shadow-md backdrop-blur-sm',
        'data-[state=open]:animate-in data-[state=open]:slide-in-from-right-4 data-[state=open]:fade-in-0',
        'data-[state=closed]:animate-out data-[state=closed]:slide-out-to-right-4 data-[state=closed]:fade-out-0',
        container,
      )}
    >
      <Icon className={cn('mt-0.5 h-5 w-5 flex-shrink-0', iconColor)} strokeWidth={2.25} />
      <div className="min-w-0 flex-1">
        <RadixToast.Title className="font-sans text-sm font-semibold">{title}</RadixToast.Title>
        {description && (
          <RadixToast.Description className="mt-1 font-sans text-sm opacity-90">
            {description}
          </RadixToast.Description>
        )}
      </div>
      <RadixToast.Close
        className="rounded p-0.5 opacity-60 transition-opacity hover:opacity-100"
        aria-label="Dismiss"
      >
        <X className="h-4 w-4" />
      </RadixToast.Close>
    </RadixToast.Root>
  );
}

export const ToastViewport = RadixToast.Viewport;
export const ToastProvider = RadixToast.Provider;
