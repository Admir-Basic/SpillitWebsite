'use client';

import { CircleAlert, CircleCheck, LoaderCircle, Send } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { useCallback, useState, type ReactNode } from 'react';

import { sendSupportRequest, SUPPORT_LIMITS, type SupportError, type SupportRequest } from '@/lib/support-api';
import { buttonPrimary } from '@/lib/ui';

export const inputClass =
  'w-full rounded-input border border-border bg-surface-alt px-4 py-3 text-base text-text placeholder:text-text-muted ' +
  'focus-visible:border-highlight disabled:cursor-not-allowed';

type Status = 'idle' | 'submitting' | 'success';

/** Submit state shared by the support and delete-account forms. */
export function useSupportSubmit() {
  const [status, setStatus] = useState<Status>('idle');
  const [error, setError] = useState<SupportError | null>(null);

  const submit = useCallback(async (body: SupportRequest) => {
    setStatus('submitting');
    setError(null);
    const result = await sendSupportRequest(body);
    if (result.ok) {
      setStatus('success');
    } else {
      setError(result.error);
      setStatus('idle');
    }
  }, []);

  const reset = useCallback(() => {
    setStatus('idle');
    setError(null);
  }, []);

  return { status, error, submit, reset, submitting: status === 'submitting' };
}

type FieldProps = {
  id: string;
  label: string;
  hint?: string;
  optional?: boolean;
  children: ReactNode;
  footer?: ReactNode;
};

export function Field({ id, label, hint, optional, children, footer }: FieldProps) {
  const t = useTranslations('Forms');
  return (
    <div className="flex flex-col gap-1.5">
      <label htmlFor={id} className="flex flex-wrap items-baseline gap-x-2 font-semibold text-text">
        {label}
        {optional ? <span className="text-sm font-normal text-text-muted">({t('optional')})</span> : null}
      </label>
      {children}
      {hint || footer ? (
        <div className="flex flex-wrap justify-between gap-x-4 gap-y-1 text-sm text-text-muted">
          {hint ? <p id={`${id}-hint`}>{hint}</p> : <span />}
          {footer}
        </div>
      ) : null}
    </div>
  );
}

export function CharCounter({ count, max }: { count: number; max: number }) {
  const t = useTranslations('Forms');
  return <span className="tabular-nums">{t('counter', { count, max })}</span>;
}

/**
 * Honeypot for bots: moved off-screen (not display:none, which some bots skip), removed from the tab order
 * and hidden from assistive tech. Whatever it contains is sent as `website`; the API then fakes success.
 */
export function Honeypot({ value, onChange }: { value: string; onChange: (value: string) => void }) {
  const t = useTranslations('Forms');
  return (
    <div aria-hidden="true" className="pointer-events-none absolute -left-[10000px] top-auto h-px w-px overflow-hidden">
      <label htmlFor="website">{t('honeypot')}</label>
      <input
        id="website"
        name="website"
        type="text"
        tabIndex={-1}
        autoComplete="off"
        maxLength={SUPPORT_LIMITS.honeypot}
        value={value}
        onChange={(e) => onChange(e.target.value)}
      />
    </div>
  );
}

export function FormError({ error }: { error: SupportError | null }) {
  const t = useTranslations('Forms.errors');
  // The live region is always rendered so screen readers announce errors when they appear.
  return (
    <div role="alert" aria-live="assertive">
      {error ? (
        <p className="flex items-start gap-2 rounded-input bg-pink-soft px-4 py-3 text-sm font-medium text-pink-text">
          <CircleAlert aria-hidden className="mt-0.5 size-4 shrink-0" />
          {t(error)}
        </p>
      ) : null}
    </div>
  );
}

export function SubmitButton({ submitting, label }: { submitting: boolean; label: string }) {
  const t = useTranslations('Forms');
  return (
    <button
      type="submit"
      disabled={submitting}
      aria-busy={submitting}
      className={`${buttonPrimary} w-full sm:w-fit`}
    >
      {submitting ? (
        <LoaderCircle aria-hidden className="size-4 animate-spin motion-reduce:animate-none" />
      ) : (
        <Send aria-hidden className="size-4" />
      )}
      {submitting ? t('submitting') : label}
    </button>
  );
}

type FormSuccessProps = { title: string; body: string; againLabel?: string; onAgain?: () => void };

export function FormSuccess({ title, body, againLabel, onAgain }: FormSuccessProps) {
  return (
    <div role="status" className="flex flex-col items-start gap-3 rounded-card bg-sky-soft p-6">
      <p className="flex items-center gap-2 font-display text-xl font-bold text-sky-text">
        <CircleCheck aria-hidden className="size-5 shrink-0" />
        {title}
      </p>
      <p className="text-text">{body}</p>
      {againLabel && onAgain ? (
        <button
          type="button"
          onClick={onAgain}
          className="rounded-pill border border-border px-5 py-2 text-sm font-semibold text-text hover:bg-surface-alt"
        >
          {againLabel}
        </button>
      ) : null}
    </div>
  );
}
