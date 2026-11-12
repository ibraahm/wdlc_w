import { BadRequestException, ForbiddenException, HttpException, Injectable, Logger } from '@nestjs/common';
import { HumanVerifiedDto } from './dto/human-verified.dto';
import { AppConfig } from '../config/app-config';
import { createHmac, randomBytes, randomInt, timingSafeEqual } from 'crypto';

interface ChallengePayload {
  v: 2;
  context: string;
  left: number;
  right: number;
  iat: number;
  exp: number;
  nonce: string;
}

export interface ChallengeResult {
  question: string;
  token: string;
  expiresAt: string;
}

/** Shown to the public when the quick check fails (forms then load a new question). */
const HUMAN_CHECK_FAILED = "The quick check answer wasn't right. We've loaded a new question - please try again.";

/** How a failed check is reported; the sign-in screens word it differently from the public forms. */
export const humanCheckFailure = {
  publicForm: () => new ForbiddenException(HUMAN_CHECK_FAILED),
  cmsForm: () => new BadRequestException(HUMAN_CHECK_FAILED),
  signIn: () => new ForbiddenException('Security check failed. Please answer the verification question.'),
};

// Answers may be typed as words ("eleven"); the sums never exceed 18.
const NUMBER_WORDS = [
  'zero', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten',
  'eleven', 'twelve', 'thirteen', 'fourteen', 'fifteen', 'sixteen', 'seventeen', 'eighteen',
];

/** Reject answers submitted faster than a human could read the question. */
const MIN_SOLVE_MS = 2000;
/** Wrong guesses allowed per challenge before it is burned. */
const MAX_ATTEMPTS = 5;

@Injectable()
export class HumanVerificationService {
  private readonly logger = new Logger(HumanVerificationService.name);

  // Replay/brute-force guard: nonce -> { exp, attempts, consumed }.
  // In-memory by design - challenges are short-lived and single-instance
  // deployments are the norm here; worst case after a restart a token can be
  // replayed once within its TTL.
  private readonly seen = new Map<string, { exp: number; attempts: number; consumed: boolean }>();
  private lastSweep = 0;

  constructor(private config: AppConfig) {}

  createChallenge(context: string): ChallengeResult {
    // Easy for anyone: adding two numbers from 1 to 9. Harder sums don't stop
    // bots; the signed token, minimum solve time, single use and attempt limit do.
    const left = randomInt(1, 10);
    const right = randomInt(1, 10);

    const now = Date.now();
    const payload: ChallengePayload = {
      v: 2,
      context,
      left,
      right,
      iat: now,
      exp: now + this.config.humanVerificationTtlMs,
      nonce: randomBytes(12).toString('hex'),
    };

    const encoded = Buffer.from(JSON.stringify(payload), 'utf8').toString('base64url');
    const signature = this.sign(encoded);
    const question = `What is ${left} + ${right}?`;

    if (!this.config.isProd) {
      this.logger.log(`human verification challenge created: context=${context} expiresAt=${new Date(payload.exp).toISOString()}`);
    }

    return {
      question,
      token: `${encoded}.${signature}`,
      expiresAt: new Date(payload.exp).toISOString(),
    };
  }

  /**
   * Throws unless `dto` carries the right answer to a challenge issued for
   * `context`; returns the body without the verification fields.
   */
  assertHuman<T extends HumanVerifiedDto>(
    dto: T,
    context: string,
    failure: () => HttpException = humanCheckFailure.publicForm,
  ): Omit<T, keyof HumanVerifiedDto> {
    const { humanVerificationToken, humanVerificationAnswer, ...rest } = dto;
    if (!this.verify(humanVerificationToken, humanVerificationAnswer, context)) throw failure();
    return rest;
  }

  verify(token: string | undefined, answer: string | undefined, context: string): boolean {
    if (!token || !answer) {
      this.logger.warn(`human verification missing: context=${context} tokenPresent=${!!token} answerPresent=${!!answer}`);
      return false;
    }

    const [encoded, signature] = token.split('.');
    if (!encoded || !signature || !this.signatureMatches(encoded, signature)) {
      this.logger.warn(`human verification signature invalid: context=${context}`);
      return false;
    }

    let payload: ChallengePayload;
    try {
      payload = JSON.parse(Buffer.from(encoded, 'base64url').toString('utf8')) as ChallengePayload;
    } catch {
      this.logger.warn(`human verification payload invalid: context=${context}`);
      return false;
    }

    if (payload.v !== 2 || payload.context !== context) {
      this.logger.warn(`human verification context invalid: expected=${context} got=${payload.context ?? 'none'}`);
      return false;
    }

    const now = Date.now();
    if (now > payload.exp) {
      this.logger.warn(`human verification expired: context=${context}`);
      return false;
    }

    // Too fast to be a person reading the question.
    if (now - payload.iat < MIN_SOLVE_MS) {
      this.logger.warn(`human verification answered too quickly: context=${context} ms=${now - payload.iat}`);
      return false;
    }

    this.sweep(now);
    const state = this.seen.get(payload.nonce) ?? { exp: payload.exp, attempts: 0, consumed: false };
    if (state.consumed) {
      this.logger.warn(`human verification token replayed: context=${context}`);
      return false;
    }
    if (state.attempts >= MAX_ATTEMPTS) {
      this.logger.warn(`human verification attempts exhausted: context=${context}`);
      return false;
    }

    // Forgiving input: "11", " 11.", "eleven".
    const raw = answer.trim().toLowerCase().replace(/[.,!\s]+$/g, '');
    const word = NUMBER_WORDS.indexOf(raw);
    const normalized = word >= 0 ? String(word) : raw;
    if (!/^\d+$/.test(normalized)) {
      state.attempts += 1;
      this.seen.set(payload.nonce, state);
      this.logger.warn(`human verification answer format invalid: context=${context}`);
      return false;
    }

    const ok = Number(normalized) === payload.left + payload.right;
    if (ok) {
      state.consumed = true; // single use - a correct token cannot be replayed
    } else {
      state.attempts += 1;
      this.logger.warn(`human verification answer incorrect: context=${context}`);
    }
    this.seen.set(payload.nonce, state);
    return ok;
  }

  /** Drop expired nonce records (at most once every 60s). */
  private sweep(now: number): void {
    if (now - this.lastSweep < 60_000) return;
    this.lastSweep = now;
    for (const [nonce, state] of this.seen) {
      if (now > state.exp) this.seen.delete(nonce);
    }
  }

  private sign(encodedPayload: string): string {
    return createHmac('sha256', this.config.humanVerificationSecret).update(encodedPayload).digest('base64url');
  }

  private signatureMatches(encodedPayload: string, signature: string): boolean {
    const expected = Buffer.from(this.sign(encodedPayload), 'base64url');
    const received = Buffer.from(signature, 'base64url');
    return expected.length === received.length && timingSafeEqual(expected, received);
  }
}
