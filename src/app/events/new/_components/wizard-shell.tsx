'use client';

import * as React from 'react';
import { motion } from 'framer-motion';
import { cn } from '@/lib/cn';

export interface WizardStep {
  key: string;
  label: string;
}

interface WizardShellProps {
  steps: WizardStep[];
  currentIndex: number;
  title: string;
  subtitle?: string;
  children: React.ReactNode;
}

/**
 * Wizard chrome: progress indicator at top, then a content area.
 * The step-content is animated by the parent via AnimatePresence.
 */
export function WizardShell({ steps, currentIndex, title, subtitle, children }: WizardShellProps) {
  return (
    <div className="mx-auto max-w-3xl">
      <ProgressTrack steps={steps} currentIndex={currentIndex} />
      <header className="mt-10 mb-8">
        <p className="font-sans text-xs uppercase tracking-[0.14em] text-accent">
          Step {currentIndex + 1} of {steps.length}
        </p>
        <h1 className="mt-2 font-sans text-4xl font-bold tracking-tight">{title}</h1>
        {subtitle && <p className="mt-3 font-serif text-md text-ink-soft">{subtitle}</p>}
      </header>
      {children}
    </div>
  );
}

function ProgressTrack({ steps, currentIndex }: { steps: WizardStep[]; currentIndex: number }) {
  return (
    <ol className="flex items-center gap-2" aria-label="Wizard progress">
      {steps.map((step, i) => {
        const done = i < currentIndex;
        const current = i === currentIndex;
        return (
          <li key={step.key} className="flex flex-1 items-center gap-2">
            <div className="flex flex-1 flex-col gap-1.5">
              <div className="relative h-1 w-full overflow-hidden rounded-full bg-rule">
                <motion.div
                  initial={false}
                  animate={{ width: done ? '100%' : current ? '50%' : '0%' }}
                  transition={{ duration: 0.4, ease: [0.2, 0, 0, 1] }}
                  className={cn(
                    'absolute inset-y-0 left-0 rounded-full',
                    done || current ? 'bg-accent' : 'bg-transparent',
                  )}
                />
              </div>
              <span
                className={cn(
                  'font-sans text-xs',
                  done ? 'text-ink-soft' : current ? 'text-ink' : 'text-ink-muted',
                )}
              >
                {step.label}
              </span>
            </div>
          </li>
        );
      })}
    </ol>
  );
}
