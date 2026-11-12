import { AppConfig } from '../config/app-config';
import { HumanVerificationService } from './human-verification.service';

const READING_TIME_MS = 3000;

describe('HumanVerificationService', () => {
  let svc: HumanVerificationService;

  beforeEach(() => {
    jest.useFakeTimers();
    svc = new HumanVerificationService(new AppConfig({ HUMAN_VERIFICATION_SECRET: 'test-secret' }));
  });
  afterEach(() => {
    jest.useRealTimers();
  });

  /** A challenge and the answer a person would give: the sum of the numbers the question shows. */
  function challenge(context = 'contact') {
    const { token, question } = svc.createChallenge(context);
    const numbers = (question.match(/\d+/g) ?? []).map(Number);
    return { token, numbers, answer: numbers.reduce((a, b) => a + b, 0) };
  }

  it('asks for the sum of two single-digit numbers', () => {
    for (let i = 0; i < 50; i++) {
      const { numbers } = challenge();
      expect(numbers).toHaveLength(2);
      numbers.forEach((n) => expect(n >= 1 && n <= 9).toBe(true));
    }
  });

  it.each([
    ['as digits', (n: number) => String(n)],
    ['with stray spaces and punctuation', (n: number) => ` ${n}. `],
    ['as a word', (n: number) => ['zero', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten', 'eleven', 'twelve', 'thirteen', 'fourteen', 'fifteen', 'sixteen', 'seventeen', 'eighteen'][n].toUpperCase()],
  ])('accepts the right answer typed %s', (_how, typed) => {
    const { token, answer } = challenge();
    jest.advanceTimersByTime(READING_TIME_MS);

    expect(svc.verify(token, typed(answer), 'contact')).toBe(true);
  });

  it('rejects a wrong answer', () => {
    const { token, answer } = challenge();
    jest.advanceTimersByTime(READING_TIME_MS);

    expect(svc.verify(token, String(answer + 1), 'contact')).toBe(false);
  });

  it('rejects the right answer when it arrives faster than a person could read the question', () => {
    const { token, answer } = challenge();
    jest.advanceTimersByTime(500);

    expect(svc.verify(token, String(answer), 'contact')).toBe(false);
  });

  it('accepts a solved challenge only once', () => {
    const { token, answer } = challenge();
    jest.advanceTimersByTime(READING_TIME_MS);

    expect(svc.verify(token, String(answer), 'contact')).toBe(true);
    expect(svc.verify(token, String(answer), 'contact')).toBe(false);
  });

  it('rejects a challenge issued for a different form', () => {
    const { token, answer } = challenge('contact');
    jest.advanceTimersByTime(READING_TIME_MS);

    expect(svc.verify(token, String(answer), 'admin_login')).toBe(false);
  });
});
