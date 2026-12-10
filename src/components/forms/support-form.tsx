'use client';

import { useLocale, useTranslations } from 'next-intl';
import { useState, type FormEvent } from 'react';

import { SUPPORT_CATEGORIES, SUPPORT_LIMITS, type SupportCategory } from '@/lib/support-api';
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

/** Account deletion has its own page and form (/delete-account). */
const CATEGORIES = SUPPORT_CATEGORIES.filter((c) => c !== 'DELETE_ACCOUNT');

const EMPTY = { category: 'CONTACT' as SupportCategory, email: '', subject: '', text: '', userId: '', website: '' };

/** Contact form on /support → `POST /v1/public/support` → support inbox in the dashboard. */
export function SupportForm() {
  const t = useTranslations('Forms');
  const locale = useLocale();
  const [values, setValues] = useState(EMPTY);
  const { status, error, submit, reset, submitting } = useSupportSubmit();

  const set = <K extends keyof typeof EMPTY>(key: K, value: (typeof EMPTY)[K]) =>
    setValues((v) => ({ ...v, [key]: value }));

  const onSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (submitting) return;
    void submit({
      category: values.category,
      email: values.email.trim(),
      subject: values.subject.trim() || undefined,
      text: values.text.trim(),
      userId: values.userId.trim() || undefined,
      locale,
      website: values.website || undefined,
    });
  };

  if (status === 'success') {
    return (
      <FormSuccess
        title={t('successTitle')}
        body={t('successBody')}
        againLabel={t('again')}
        onAgain={() => {
          setValues(EMPTY);
          reset();
        }}
      />
    );
  }

  return (
    <form onSubmit={onSubmit} className="relative flex flex-col gap-5">
      <fieldset disabled={submitting} className="flex min-w-0 flex-col gap-5">
        <Field id="support-category" label={t('category')}>
          <select
            id="support-category"
            name="category"
            required
            value={values.category}
            onChange={(e) => set('category', e.target.value as SupportCategory)}
            className={inputClass}
          >
            {CATEGORIES.map((category) => (
              <option key={category} value={category}>
                {t(`categories.${category}`)}
              </option>
            ))}
          </select>
        </Field>

        <Field id="support-email" label={t('email')} hint={t('emailHint')}>
          <input
            id="support-email"
            name="email"
            type="email"
            required
            autoComplete="email"
            inputMode="email"
            maxLength={SUPPORT_LIMITS.email}
            aria-describedby="support-email-hint"
            value={values.email}
            onChange={(e) => set('email', e.target.value)}
            className={inputClass}
          />
        </Field>

        <Field id="support-subject" label={t('subject')} optional>
          <input
            id="support-subject"
            name="subject"
            type="text"
            maxLength={SUPPORT_LIMITS.subject}
            value={values.subject}
            onChange={(e) => set('subject', e.target.value)}
            className={inputClass}
          />
        </Field>

        <Field
          id="support-text"
          label={t('message')}
          hint={t('messageHint')}
          footer={<CharCounter count={values.text.length} max={SUPPORT_LIMITS.text} />}
        >
          <textarea
            id="support-text"
            name="text"
            required
            rows={6}
            maxLength={SUPPORT_LIMITS.text}
            aria-describedby="support-text-hint"
            value={values.text}
            onChange={(e) => set('text', e.target.value)}
            className={`${inputClass} resize-y`}
          />
        </Field>

        <Field id="support-user-id" label={t('userId')} hint={t('userIdHint')}>
          <input
            id="support-user-id"
            name="userId"
            type="text"
            autoComplete="off"
            spellCheck={false}
            maxLength={SUPPORT_LIMITS.userId}
            aria-describedby="support-user-id-hint"
            value={values.userId}
            onChange={(e) => set('userId', e.target.value)}
            className={`${inputClass} font-mono`}
          />
        </Field>

        <Honeypot value={values.website} onChange={(value) => set('website', value)} />
      </fieldset>

      <FormError error={error} />
      <SubmitButton submitting={submitting} label={t('submit')} />
    </form>
  );
}
