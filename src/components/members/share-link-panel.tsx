'use client';

import { useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { Check, Copy } from 'lucide-react';

import { Button } from '@/components/ui/button';

interface ShareLinkPanelProps {
  /** The URL to share. */
  url: string;
  /** Optional note shown above the URL field — explain why this is being shown. */
  note?: React.ReactNode;
  /** Optional class hook for the outer wrapper. */
  className?: string;
}

/**
 * "Copy this link" UI block. Used inline when an invitation email failed
 * (so the admin can share via WhatsApp / Slack / etc.) and inside dialogs
 * via the same component for consistent UX.
 *
 * Phase 8 will reuse this for: custom branded share URL on Marquee tier,
 * share-this-event public link, planner-hire link, etc.
 */
export function ShareLinkPanel({ url, note, className }: ShareLinkPanelProps) {
  const [copied, setCopied] = useState(false);

  async function copy() {
    try {
      await navigator.clipboard.writeText(url);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      // Older browsers / insecure contexts — select + manual copy as fallback.
      const node = document.createElement('input');
      node.value = url;
      document.body.appendChild(node);
      node.select();
      document.execCommand?.('copy');
      document.body.removeChild(node);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    }
  }

  return (
    <div className={className}>
      {note && <div className="mb-3 font-serif text-md text-ink-soft">{note}</div>}
      <div className="flex items-stretch gap-2">
        <code
          className="min-w-0 flex-1 truncate rounded border border-rule bg-bg px-3 py-2 font-mono text-sm text-ink-soft"
          title={url}
        >
          {url}
        </code>
        <Button variant="secondary" onClick={copy} type="button">
          <AnimatePresence mode="wait" initial={false}>
            {copied ? (
              <motion.span
                key="ok"
                initial={{ opacity: 0, scale: 0.9 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 0.9 }}
                className="inline-flex items-center gap-1.5"
              >
                <Check className="h-3.5 w-3.5" /> Copied
              </motion.span>
            ) : (
              <motion.span
                key="copy"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                className="inline-flex items-center gap-1.5"
              >
                <Copy className="h-3.5 w-3.5" /> Copy
              </motion.span>
            )}
          </AnimatePresence>
        </Button>
      </div>
    </div>
  );
}
