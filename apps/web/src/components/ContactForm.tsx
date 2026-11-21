'use client';

import { useState, type FormEvent } from 'react';
import { HumanVerificationField, QUICK_CHECK_PROMPT, isChallengeRejection, useHumanVerification } from './HumanVerification';
import { postForm } from './form-shared';

export type Field =
  | { name: string; label: string; type: 'text' | 'email' | 'tel'; required?: boolean; optional?: boolean }
  | { name: string; label: string; type: 'textarea'; required?: boolean; optional?: boolean }
  | { name: string; label: string; type: 'select'; options: string[]; required?: boolean; optional?: boolean };

export default function ContactForm({
  fields,
  submitLabel = 'Submit',
  successMessage = "Thanks - we've received your message and will respond shortly.",
  verificationContext = 'form_submit',
  formSlug,
}: {
  fields: Field[];
  submitLabel?: string;
  successMessage?: string;
  /** The human-verification context the quick check is issued and checked for. */
  verificationContext?: string;
  /** CMS form the submission is filed under. */
  formSlug: string;
}) {
  const [submitted, setSubmitted] = useState(false);
  const [error, setError] = useState('');
  const [pending, setPending] = useState(false);
  const humanVerification = useHumanVerification(verificationContext, true);

  async function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError('');
    if (!humanVerification.challenge || !humanVerification.answer.trim()) {
      setError(QUICK_CHECK_PROMPT);
      return;
    }

    const form = e.currentTarget;
    const data: Record<string, string> = {};
    for (const field of fields) {
      const el = form.elements.namedItem(field.name) as HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement | null;
      if (el) data[field.name] = el.value;
    }
    setPending(true);
    try {
      const result = await postForm(`/api/form-submit/${formSlug}`, {
        data,
        verificationAction: verificationContext,
        ...humanVerification.fields,
      });
      if (result.ok) {
        setSubmitted(true);
        return;
      }
      const message = result.error || 'Submission failed. Please try again.';
      if (isChallengeRejection(result.status, message)) {
        void humanVerification.refresh();
        setError(/quick check/i.test(message) ? message : "The quick check answer wasn't right. We've loaded a new question - please try again.");
      } else {
        setError(message);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Submission failed. Please try again.');
    } finally {
      setPending(false);
    }
  }

  if (submitted) {
    return (
      <div className="callout callout-ok" role="status">
        <p className="font-semibold">{successMessage}</p>
      </div>
    );
  }

  return (
    <form onSubmit={handleSubmit} className="form">
      {fields.map((field) => (
        <div key={field.name}>
          <label htmlFor={field.name} className="label">
            {field.label}
            {field.optional && <span> (optional)</span>}
          </label>

          {field.type === 'textarea' ? (
            <textarea
              id={field.name}
              name={field.name}
              required={field.required}
              rows={5}
              className="input"
            />
          ) : field.type === 'select' ? (
            <select
              id={field.name}
              name={field.name}
              required={field.required}
              defaultValue=""
              className="input"
            >
              <option value="" disabled>Select…</option>
              {field.options.map((opt) => (
                <option key={opt} value={opt}>{opt}</option>
              ))}
            </select>
          ) : (
            <input
              id={field.name}
              name={field.name}
              type={field.type}
              required={field.required}
              className="input"
            />
          )}
        </div>
      ))}

      <HumanVerificationField
        answer={humanVerification.answer}
        challenge={humanVerification.challenge}
        error={humanVerification.error}
        loading={humanVerification.loading}
        onAnswerChange={humanVerification.setAnswer}
        onRefresh={() => {
          void humanVerification.refresh();
        }}
      />

      {error && (
        <p className="error" role="alert">{error}</p>
      )}

      <div>
        <button type="submit" disabled={pending} className="button">
          {pending ? 'Sending…' : submitLabel}
        </button>
      </div>
    </form>
  );
}
