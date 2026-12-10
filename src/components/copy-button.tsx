'use client';

import { Check, Copy } from 'lucide-react';
import { useEffect, useState } from 'react';

type CopyButtonProps = {
  value: string;
  label: string;
  copiedLabel: string;
  failedLabel: string;
};

/** Copies `value` to the clipboard and announces the result to screen readers. */
export function CopyButton({ value, label, copiedLabel, failedLabel }: CopyButtonProps) {
  const [state, setState] = useState<'idle' | 'copied' | 'failed'>('idle');

  useEffect(() => {
    if (state !== 'copied') return;
    const timer = setTimeout(() => setState('idle'), 2500);
    return () => clearTimeout(timer);
  }, [state]);

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(value);
      setState('copied');
    } catch {
      setState('failed');
    }
  };

  return (
    <div className="flex flex-col items-center gap-2">
      <button
        type="button"
        onClick={copy}
        className="inline-flex items-center gap-2 rounded-pill border border-border bg-surface px-6 py-3 font-semibold text-text transition-colors hover:bg-surface-alt"
      >
        {state === 'copied' ? (
          <Check aria-hidden className="size-4 text-highlight" />
        ) : (
          <Copy aria-hidden className="size-4" />
        )}
        {state === 'copied' ? copiedLabel : label}
      </button>
      <p role="status" className="min-h-5 text-sm text-text-muted">
        {state === 'failed' ? failedLabel : null}
      </p>
    </div>
  );
}
