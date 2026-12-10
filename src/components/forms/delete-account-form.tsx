'use client';

import { useLocale, useTranslations } from 'next-intl';
import { useState, type FormEvent } from 'react';

import { SUPPORT_LIMITS } from '@/lib/support-api';
import {
  CharCounter,
  Field,
  FormError,
  FormSuccess,
  Honeypot,
  inputClass,
  SubmitButton,
  useSupportSubmit,
} from './form-controls';

/** Ticket text when the note is empty. Read by support staff (not UI copy), so it stays in English. */
const DEFAULT_TEXT = 'Please delete my Spillit account (request sent from the website).';

const EMPTY = { email: '', userId: '', note: '', confirmed: false, website: '' };

/**
 * Web account deletion request (Google Play requirement) → DELETE_ACCOUNT ticket (HIGH priority) in the dashboard.
 * Support verifies ownership and deletes the account within 30 days (PLAN.md §11, §14.1).
 */
export function DeleteAccountForm() {
  const t = useTranslations('Forms');
  const tDelete = useTranslations('DeleteAccount');
  const locale = useLocale();
  const [values, setValues] = useState(EMPTY);
  const { status, error, submit, submitting } = useSupportSubmit();

  const set = <K extends keyof typeof EMPTY>(key: K, value: (typeof EMPTY)[K]) =>
    setValues((v) => ({ ...v, [key]: value }));

  const onSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (submitting) return;
    void submit({
      category: 'DELETE_ACCOUNT',
      email: values.email.trim(),
      text: values.note.trim() || DEFAULT_TEXT,
      userId: values.userId.trim() || undefined,
      locale,
      website: values.website || undefined,
    });
  };

  if (status === 'success') {
    return <FormSuccess title={tDelete('form.successTitle')} body={tDelete('form.successBody')} />;
  }

  return (
    <form onSubmit={onSubmit} className="relative flex flex-col gap-5">
      <fieldset disabled={submitting} className="flex min-w-0 flex-col gap-5">
        <Field id="delete-email" label={t('email')} hint={t('emailHint')}>
          <input
            id="delete-email"
            name="email"
            type="email"
            required
            autoComplete="email"
            inputMode="email"
            maxLength={SUPPORT_LIMITS.email}
            aria-describedby="delete-email-hint"
            value={values.email}
            onChange={(e) => set('email', e.target.value)}
            className={inputClass}
          />
        </Field>

        <Field id="delete-user-id" label={t('userId')} hint={tDelete('form.userIdHint')}>
          <input
            id="delete-user-id"
            name="userId"
            type="text"
            autoComplete="off"
            spellCheck={false}
            maxLength={SUPPORT_LIMITS.userId}
            aria-describedby="delete-user-id-hint"
            value={values.userId}
            onChange={(e) => set('userId', e.target.value)}
            className={`${inputClass} font-mono`}
          />
        </Field>

        <Field
          id="delete-note"
          label={tDelete('form.note')}
          hint={tDelete('form.noteHint')}
          optional
          footer={<CharCounter count={values.note.length} max={SUPPORT_LIMITS.text} />}
        >
          <textarea
            id="delete-note"
            name="note"
            rows={4}
            maxLength={SUPPORT_LIMITS.text}
            aria-describedby="delete-note-hint"
            value={values.note}
            onChange={(e) => set('note', e.target.value)}
            className={`${inputClass} resize-y`}
          />
        </Field>

        <label htmlFor="delete-confirm" className="flex items-start gap-3 text-text">
          <input
            id="delete-confirm"
            name="confirm"
            type="checkbox"
            required
            checked={values.confirmed}
            onChange={(e) => set('confirmed', e.target.checked)}
            className="mt-1 size-5 shrink-0 accent-accent"
          />
          <span>{tDelete('form.confirm')}</span>
        </label>

        <Honeypot value={values.website} onChange={(value) => set('website', value)} />
      </fieldset>

      <FormError error={error} />
      <SubmitButton submitting={submitting} label={tDelete('form.submit')} />
    </form>
  );
}
