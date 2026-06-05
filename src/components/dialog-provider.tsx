'use client';

import * as React from 'react';
import { ConfirmDialog, type DialogKind } from './ui/confirm-dialog';

/**
 * Imperative dialog API — replaces `window.confirm` / `window.alert` with
 * promise-returning calls that render a styled, accessible dialog.
 *
 *   const { confirm, alert } = useDialog();
 *
 *   const ok = await confirm({
 *     kind: 'destructive',
 *     title: 'Withdraw proposal?',
 *     description: 'Objections against it will also be withdrawn.',
 *     confirmLabel: 'Withdraw',
 *   });
 *   if (!ok) return;
 *
 *   await alert({ kind: 'success', title: 'All set.', description: 'Your event is provisioned.' });
 *
 * The provider holds a single dialog at a time. Subsequent calls while one
 * is open will replace it (last write wins) — a typical pattern; if we need
 * stacking, swap the state for a queue.
 */

export interface ConfirmOptions {
  kind?: DialogKind;
  title: string;
  description?: React.ReactNode;
  confirmLabel?: string;
  cancelLabel?: string;
  /** Force explicit choice — overlay click and Escape disabled. */
  trapDismiss?: boolean;
}

export interface AlertOptions extends Omit<ConfirmOptions, 'cancelLabel'> {}

interface DialogApi {
  confirm: (opts: ConfirmOptions) => Promise<boolean>;
  alert: (opts: AlertOptions) => Promise<void>;
}

const DialogContext = React.createContext<DialogApi | null>(null);

interface InternalState extends ConfirmOptions {
  /** When true, hides the cancel button (alert mode). */
  isAlert: boolean;
  resolve: (result: boolean) => void;
}

export function DialogProvider({ children }: { children: React.ReactNode }) {
  const [state, setState] = React.useState<InternalState | null>(null);

  const close = React.useCallback(
    (result: boolean) => {
      setState((current) => {
        // Resolve outside of the setter to avoid double-resolving on quick re-renders.
        if (current) {
          // Defer so React can finish the state update before user callbacks run.
          queueMicrotask(() => current.resolve(result));
        }
        return null;
      });
    },
    [],
  );

  const confirm = React.useCallback<DialogApi['confirm']>(
    (opts) => {
      return new Promise<boolean>((resolve) => {
        // Replace any in-flight dialog. Resolve the old one as `false`.
        setState((prev) => {
          if (prev) queueMicrotask(() => prev.resolve(false));
          return { ...opts, isAlert: false, resolve };
        });
      });
    },
    [],
  );

  const alert = React.useCallback<DialogApi['alert']>(
    (opts) => {
      return new Promise<void>((resolve) => {
        setState((prev) => {
          if (prev) queueMicrotask(() => prev.resolve(false));
          return { ...opts, isAlert: true, resolve: () => resolve() };
        });
      });
    },
    [],
  );

  const api = React.useMemo<DialogApi>(() => ({ confirm, alert }), [confirm, alert]);

  return (
    <DialogContext.Provider value={api}>
      {children}
      <ConfirmDialog
        open={state !== null}
        kind={state?.kind}
        title={state?.title ?? ''}
        description={state?.description}
        confirmLabel={state?.confirmLabel}
        cancelLabel={state?.cancelLabel}
        hideCancel={state?.isAlert ?? false}
        trapDismiss={state?.trapDismiss}
        onConfirm={() => close(true)}
        onCancel={() => close(false)}
      />
    </DialogContext.Provider>
  );
}

export function useDialog(): DialogApi {
  const ctx = React.useContext(DialogContext);
  if (!ctx) {
    throw new Error('useDialog must be used within a <DialogProvider>. Wrap your app root.');
  }
  return ctx;
}
