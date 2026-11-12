import { AppConfig } from '../config/app-config';
import { HumanVerificationService } from './human-verification.service';

describe('HumanVerificationService', () => {
  const realNow = Date.now;
  let now = 1_800_000_000_000;
  let svc: HumanVerificationService;

  beforeEach(() => {
    now = 1_800_000_000_000;
    Date.now = () => now;
    svc = new HumanVerificationService(new AppConfig({ HUMAN_VERIFICATION_SECRET: 'test-secret' }));
  });
  afterAll(() => { Date.now = realNow; });

  function issue(ctx = 'contact') {
    const c = svc.createChallenge(ctx);
    const [, a, b] = c.question.match(/^What is (\d) \+ (\d)\?$/) ?? [];
    return { token: c.token, sum: Number(a) + Number(b), question: c.question };
  }

  it('asks an easy addition of two numbers from 1 to 9', () => {
    for (let i = 0; i < 50; i++) expect(issue().question).toMatch(/^What is [1-9] \+ [1-9]\?$/);
  });

  it('accepts the right answer typed loosely or as a word', () => {
    const words = ['zero', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten', 'eleven', 'twelve', 'thirteen', 'fourteen', 'fifteen', 'sixteen', 'seventeen', 'eighteen'];
    for (const form of [(n: number) => String(n), (n: number) => ` ${n}. `, (n: number) => words[n].toUpperCase()]) {
      const { token, sum } = issue();
      now += 3000;
      expect(svc.verify(token, form(sum), 'contact')).toBe(true);
    }
  });

  it('rejects wrong answers, answers faster than 2 seconds, replays and other contexts', () => {
    let t = issue();
    now += 3000;
    expect(svc.verify(t.token, String(t.sum + 1), 'contact')).toBe(false);

    t = issue();
    now += 500;
    expect(svc.verify(t.token, String(t.sum), 'contact')).toBe(false);

    t = issue();
    now += 3000;
    expect(svc.verify(t.token, String(t.sum), 'contact')).toBe(true);
    expect(svc.verify(t.token, String(t.sum), 'contact')).toBe(false);

    t = issue('contact');
    now += 3000;
    expect(svc.verify(t.token, String(t.sum), 'admin_login')).toBe(false);
  });
});
