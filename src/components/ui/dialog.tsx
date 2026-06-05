'use client';

import * as React from 'react';
import * as DialogPrimitive from '@radix-ui/react-dialog';
import { AnimatePresence, motion } from 'framer-motion';
import { X } from 'lucide-react';
import { cn } from '@/lib/cn';

/**
 * Low-level dialog primitive. Wraps Radix Dialog for accessibility (focus
 * trap, escape handling, portal, scroll lock) and adds Framer Motion entry/exit.
 *
 * Most callers should use the imperative `useDialog()` API from
 * `@/components/dialog-provider` instead of composing this by hand. This file
 * is the building block — `confirm-dialog.tsx` and `dialog-provider.tsx`
 * stack on top.
 */

interface DialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  /** Click on the dim overlay closes the dialog. Defaults true; set false for destructive flows. */
  dismissOnOverlayClick?: boolean;
  /** Show the small × in the top-right. Defaults true. */
  showCloseButton?: boolean;
  /** Width class — defaults to small. */
  size?: 'sm' | 'md' | 'lg';
  /** ARIA label/title for screen readers. Mirrors the visible title. */
  ariaTitle: string;
  ariaDescription?: string;
  children: React.ReactNode;
}

const SIZE_MAX_WIDTH: Record<NonNullable<DialogProps['size']>, string> = {
  sm: 'max-w-sm',
  md: 'max-w-md',
  lg: 'max-w-lg',
};

export function Dialog({
  open,
  onOpenChange,
  dismissOnOverlayClick = true,
  showCloseButton = true,
  size = 'sm',
  ariaTitle,
  ariaDescription,
  children,
}: DialogProps) {
  return (
    <DialogPrimitive.Root open={open} onOpenChange={onOpenChange}>
      <AnimatePresence>
        {open && (
          <DialogPrimitive.Portal forceMount>
            <DialogPrimitive.Overlay asChild>
              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.18, ease: [0.2, 0, 0, 1] }}
                className="fixed inset-0 z-40 bg-ink/40 backdrop-blur-[2px]"
              />
            </DialogPrimitive.Overlay>

            <DialogPrimitive.Content
              asChild
              onPointerDownOutside={(e) => {
                if (!dismissOnOverlayClick) e.preventDefault();
              }}
              onInteractOutside={(e) => {
                if (!dismissOnOverlayClick) e.preventDefault();
              }}
            >
              <motion.div
                initial={{ opacity: 0, y: 8, scale: 0.98 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={{ opacity: 0, y: 4, scale: 0.98 }}
                transition={{ duration: 0.22, ease: [0.2, 0, 0, 1] }}
                className={cn(
                  'fixed left-1/2 top-1/2 z-50 w-[calc(100vw-2rem)] -translate-x-1/2 -translate-y-1/2',
                  'rounded-md border border-rule bg-bg shadow-lg focus:outline-none',
                  SIZE_MAX_WIDTH[size],
                )}
              >
                {/* Required for accessibility — visually hidden but in DOM */}
                <DialogPrimitive.Title className="sr-only">{ariaTitle}</DialogPrimitive.Title>
                {ariaDescription && (
                  <DialogPrimitive.Description className="sr-only">
                    {ariaDescription}
                  </DialogPrimitive.Description>
                )}

                {showCloseButton && (
                  <DialogPrimitive.Close asChild>
                    <button
                      type="button"
                      aria-label="Close"
                      className="absolute right-3 top-3 rounded-full p-1.5 text-ink-muted transition-colors hover:bg-bg-soft hover:text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"
                    >
                      <X className="h-4 w-4" />
                    </button>
                  </DialogPrimitive.Close>
                )}

                {children}
              </motion.div>
            </DialogPrimitive.Content>
          </DialogPrimitive.Portal>
        )}
      </AnimatePresence>
    </DialogPrimitive.Root>
  );
}
