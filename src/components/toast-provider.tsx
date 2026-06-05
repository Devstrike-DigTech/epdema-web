'use client';

import * as React from 'react';

import { ToastKind, ToastProvider, ToastView, ToastViewport } from '@/components/ui/toast';

/**
 * Imperative toast API. Mirrors the [DialogProvider] / [useDialog] pattern —
 * components grab `useToast()` from anywhere in the tree and fire toasts
 * without prop-drilling a callback.
 *
 *   const { toast } = useToast();
 *
 *   toast.success('Reminders cancelled');
 *   toast.error('Couldn\'t cancel', err.message);
 *   toast.info('Look at this thing', { duration: 6000 });
 *   const id = toast({ kind: 'warning', title: '...', description: '...', duration: null });
 *   toast.dismiss(id);
 *
 * Multiple toasts can be active at once — they stack in the viewport in the
 * order they were fired (Radix handles z-index + focus). Auto-dismiss after
 * 5s by default; pass `duration: null` for sticky toasts that require a click.
 */

export interface ToastOptions {
  kind?: ToastKind;
  title: React.ReactNode;
  description?: React.ReactNode;
  /**
   * Auto-dismiss timeout in ms. Defaults to 5000.
   * Pass `null` for sticky toasts (rare — usually a confirm dialog is better).
   */
  duration?: number | null;
}

interface ActiveToast extends ToastOptions {
  id: string;
  open: boolean;
}

interface ToastApi {
  /** Fire a toast. Returns the id you can pass to dismiss() to close early. */
  (options: ToastOptions): string;
  success: (title: React.ReactNode, description?: React.ReactNode) => string;
  error: (title: React.ReactNode, description?: React.ReactNode) => string;
  warning: (title: React.ReactNode, description?: React.ReactNode) => string;
  info: (title: React.ReactNode, description?: React.ReactNode) => string;
  dismiss: (id: string) => void;
}

const ToastContext = React.createContext<ToastApi | null>(null);

const DEFAULT_DURATION_MS = 5000;
let counter = 0;

/**
 * Mount once near the root. Wraps `Radix ToastProvider` and exposes the
 * imperative API via context.
 */
export function ToasterProvider({ children }: { children: React.ReactNode }) {
  const [toasts, setToasts] = React.useState<ActiveToast[]>([]);

  const dismiss = React.useCallback((id: string) => {
    // Flip `open` to false so the exit animation plays; remove after a tick.
    setToasts((prev) => prev.map((t) => (t.id === id ? { ...t, open: false } : t)));
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 220);
  }, []);

  const fire = React.useCallback((options: ToastOptions): string => {
    const id = `toast-${++counter}`;
    setToasts((prev) => [...prev, { ...options, id, open: true }]);
    return id;
  }, []);

  // Stable API surface — `fire` itself is callable, with named methods hung
  // off it for the common kinds.
  const api = React.useMemo<ToastApi>(() => {
    const fn = ((options: ToastOptions) => fire(options)) as ToastApi;
    fn.success = (title, description) =>
      fire({ kind: 'success', title, description });
    fn.error = (title, description) =>
      fire({ kind: 'error', title, description });
    fn.warning = (title, description) =>
      fire({ kind: 'warning', title, description });
    fn.info = (title, description) =>
      fire({ kind: 'info', title, description });
    fn.dismiss = dismiss;
    return fn;
  }, [fire, dismiss]);

  return (
    <ToastContext.Provider value={api}>
      <ToastProvider swipeDirection="right" duration={DEFAULT_DURATION_MS}>
        {children}
        {toasts.map((t) => (
          <ToastView
            key={t.id}
            kind={t.kind}
            title={t.title}
            description={t.description}
            duration={t.duration === null ? Infinity : (t.duration ?? DEFAULT_DURATION_MS)}
            open={t.open}
            onOpenChange={(open) => {
              if (!open) dismiss(t.id);
            }}
          />
        ))}
        <ToastViewport className="fixed bottom-4 right-4 z-50 flex w-[min(420px,calc(100vw-2rem))] flex-col gap-2 outline-none" />
      </ToastProvider>
    </ToastContext.Provider>
  );
}

/**
 * Grab the toast API. Throws if called outside [ToasterProvider] so missing
 * provider mounts fail loudly instead of silently no-op'ing.
 */
export function useToast(): { toast: ToastApi } {
  const ctx = React.useContext(ToastContext);
  if (!ctx) {
    throw new Error('useToast must be used inside a <ToasterProvider>');
  }
  return { toast: ctx };
}
