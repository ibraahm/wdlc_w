'use client';

import { useCallback, useEffect, useId, useRef, useState } from 'react';

import { challengeUrl, humanVerificationFields, type Challenge } from '@wdlc/shared/human-verification/challenge';

export const QUICK_CHECK_PROMPT = 'Please answer the quick check (the small sum above the submit button).';

/**
 * True when a submission was turned down by the quick check. A challenge is
 * single-use, so the form must load a fresh one before the visitor retries.
 * The backend answers 403 for this; the wording match covers its messages.
 */
export const isChallengeRejection = (status: number, message: string) =>
  status === 403 || /security|quick check/i.test(message);

export function useHumanVerification(context: string, enabled: boolean) {
  const [challenge, setChallenge] = useState<Challenge | null>(null);
  const [answer, setAnswer] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const retried = useRef(false);

  const refresh = useCallback(async (): Promise<Challenge | null> => {
    setLoading(true);
    setError('');
    try {
      const res = await fetch(challengeUrl(context), {
        cache: 'no-store',
      });
      if (!res.ok) throw new Error(res.status === 429 ? 'busy' : 'unavailable');
      const next = (await res.json()) as Challenge;
      if (!next?.question || !next?.token) throw new Error('unavailable');
      retried.current = false;
      setChallenge(next);
      setAnswer('');
      return next;
    } catch (err) {
      setChallenge(null);
      // One quiet automatic retry covers a brief hiccup (e.g. a restart).
      if (!retried.current) {
        retried.current = true;
        await new Promise((r) => setTimeout(r, 1500));
        return refresh();
      }
      setError(
        err instanceof Error && err.message === 'busy'
          ? 'Too many attempts right now. Please wait a minute, then tap Try again.'
          : "We couldn't load the question. Please tap Try again.",
      );
      return null;
    } finally {
      setLoading(false);
    }
  }, [context]);

  useEffect(() => {
    if (!enabled) return;
    void refresh();
  }, [enabled, refresh]);

  // Fetch a fresh question shortly before this one expires, so a slow form
  // isn't rejected at submit time.
  useEffect(() => {
    if (!challenge?.expiresAt) return;
    const ms = new Date(challenge.expiresAt).getTime() - Date.now() - 30_000;
    if (!Number.isFinite(ms) || ms <= 0) return;
    const t = setTimeout(() => void refresh(), ms);
    return () => clearTimeout(t);
  }, [challenge, refresh]);

  return {
    answer,
    challenge,
    error,
    loading,
    refresh,
    setAnswer,
    /** The solved challenge, as the submission body carries it. */
    fields: humanVerificationFields(challenge?.token, answer.trim() || undefined),
  };
}

export function HumanVerificationField({
  answer,
  challenge,
  error,
  loading,
  onAnswerChange,
  onRefresh,
}: {
  answer: string;
  challenge: Challenge | null;
  error?: string;
  loading: boolean;
  onAnswerChange: (value: string) => void;
  onRefresh: () => void;
}) {
  const inputId = useId();

  return (
    <div className="fieldset gap-2">
      <label htmlFor={inputId} className="label mb-0">
        Quick check *
      </label>
      <p className="copy text-[0.9375rem]" aria-live="polite">
        {loading
          ? 'Loading a question…'
          : challenge
            ? <>To show you&apos;re a person, what is <strong className="text-ink">{challenge.question.replace(/^What is\s*/i, '').replace(/\?$/, '')}</strong>?</>
            : 'The question did not load.'}
      </p>
      <div className="flex items-center gap-4">
        <input
          id={inputId}
          inputMode="numeric"
          autoComplete="off"
          placeholder="Answer"
          value={answer}
          onChange={(event) => onAnswerChange(event.target.value)}
          className="input w-28"
          disabled={!challenge || loading}
        />
        <button
          type="button"
          onClick={onRefresh}
          className="link min-h-[44px] whitespace-nowrap text-[0.9375rem]"
          disabled={loading}
        >
          {challenge ? 'Different question' : 'Try again'}
        </button>
      </div>
      {error ? <p className="error">{error}</p> : null}
    </div>
  );
}
