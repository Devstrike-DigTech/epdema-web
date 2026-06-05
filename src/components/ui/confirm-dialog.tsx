'use client';

import * as React from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  HelpCircle,
  Info,
  XCircle,
  type LucideIcon,
} from 'lucide-react';

import { Dialog } from './dialog';
import { Button, type ButtonProps } from './button';
import { cn } from '@/lib/cn';

/**
 * Visual + semantic kinds. Maps to an icon, an icon color, and the default
 * variant of the primary action button. Add more here as new flows need them.
 */
export type DialogKind = 'confirm' | 'destructive' | 'info' | 'warning' | 'success' | 'error';

interface KindStyle {
  icon: LucideIcon;
  iconClass: string;
  iconBg: string;
  /** Variant of the primary action button. */
  primaryVariant: NonNullable<ButtonProps['variant']>;
  /** Default confirm label per kind. Can be overridden per call. */
  defaultConfirmLabel: string;
  /**
   * When true, dismissing via overlay click / Escape is disabled. Forces an
   * explicit action — useful for destructive flows so a stray click doesn't
   * resolve the promise to "false" silently.
   */
  trapDismiss: boolean;
}

const KIND_STYLES: Record<DialogKind, KindStyle> = {
  confirm: {
    icon: HelpCircle,
    iconClass: 'text-accent',
    iconBg: 'bg-accent/10',
    primaryVariant: 'primary',
    defaultConfirmLabel: 'Confirm',
    trapDismiss: false,
  },
  destructive: {
    icon: AlertTriangle,
    iconClass: 'text-danger',
    iconBg: 'bg-danger/10',
    primaryVariant: 'danger',
    defaultConfirmLabel: 'Delete',
    trapDismiss: true,
  },
  info: {
    icon: Info,
    iconClass: 'text-accent',
    iconBg: 'bg-accent/10',
    primaryVariant: 'primary',
    defaultConfirmLabel: 'Got it',
    trapDismiss: false,
  },
  warning: {
    icon: AlertTriangle,
    iconClass: 'text-warning',
    iconBg: 'bg-warning/10',
    primaryVariant: 'primary',
    defaultConfirmLabel: 'OK',
    trapDismiss: false,
  },
  success: {
    icon: CheckCircle2,
    iconClass: 'text-success',
    iconBg: 'bg-success/10',
    primaryVariant: 'primary',
    defaultConfirmLabel: 'Continue',
    trapDismiss: false,
  },
  error: {
    icon: XCircle,
    iconClass: 'text-danger',
    iconBg: 'bg-danger/10',
    primaryVariant: 'primary',
    defaultConfirmLabel: 'Close',
    trapDismiss: false,
  },
};

export interface ConfirmDialogProps {
  open: boolean;
  kind?: DialogKind;
  title: string;
  /** Body text (plain string) or fully-formed React (for richer content). */
  description?: React.ReactNode;
  confirmLabel?: string;
  cancelLabel?: string;
  /** Hide the cancel button — turns the dialog into an alert (single OK). */
  hideCancel?: boolean;
  /** Force the user to choose explicitly (no overlay/escape dismiss). */
  trapDismiss?: boolean;
  onConfirm: () => void;
  onCancel: () => void;
}

export function ConfirmDialog({
  open,
  kind = 'confirm',
  title,
  description,
  confirmLabel,
  cancelLabel = 'Cancel',
  hideCancel = false,
  trapDismiss,
  onConfirm,
  onCancel,
}: ConfirmDialogProps) {
  const style = KIND_STYLES[kind];
  const Icon = style.icon;
  const dismissOnOverlay = !(trapDismiss ?? style.trapDismiss);

  return (
    <Dialog
      open={open}
      onOpenChange={(o) => {
        if (!o) onCancel();
      }}
      dismissOnOverlayClick={dismissOnOverlay}
      showCloseButton={!hideCancel}
      ariaTitle={title}
      ariaDescription={typeof description === 'string' ? description : undefined}
      size="sm"
    >
      <div className="p-6">
        <div className="flex items-start gap-4">
          <div
            className={cn(
              'flex h-10 w-10 shrink-0 items-center justify-center rounded-full',
              style.iconBg,
            )}
          >
            <Icon className={cn('h-5 w-5', style.iconClass)} aria-hidden />
          </div>
          <div className="min-w-0 flex-1 pt-1">
            <h2 className="font-sans text-lg font-bold text-ink">{title}</h2>
            {description && (
              <div className="mt-2 font-serif text-md text-ink-soft">
                {typeof description === 'string' ? <p>{description}</p> : description}
              </div>
            )}
          </div>
        </div>

        <div className="mt-6 flex justify-end gap-2">
          {!hideCancel && (
            <Button variant="ghost" onClick={onCancel} autoFocus={kind === 'destructive'}>
              {cancelLabel}
            </Button>
          )}
          <Button
            variant={style.primaryVariant}
            onClick={onConfirm}
            autoFocus={kind !== 'destructive'}
          >
            {confirmLabel ?? style.defaultConfirmLabel}
          </Button>
        </div>
      </div>
    </Dialog>
  );
}
