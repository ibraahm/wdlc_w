import { describe, expect, it } from 'vitest';
import { bypassToken, constantTimeEqual, isValidBypass, retryAfter } from './maintenance';

const PASSWORD = 'team-password-1';
const hour = 3_600_000;

describe('constantTimeEqual', () => {
  it('matches equal strings and rejects every difference', () => {
    expect(constantTimeEqual('abc', 'abc')).toBe(true);
    expect(constantTimeEqual('abc', 'abd')).toBe(false);
    expect(constantTimeEqual('abc', 'abcd')).toBe(false);
    expect(constantTimeEqual('', '')).toBe(true);
  });
});

describe('the maintenance bypass cookie', () => {
  it('accepts a token it just issued', async () => {
    const token = await bypassToken(PASSWORD, Date.now() + hour);
    expect(await isValidBypass(token, PASSWORD)).toBe(true);
  });

  it('rejects one signed with a different password, so changing it signs everyone out', async () => {
    const token = await bypassToken(PASSWORD, Date.now() + hour);
    expect(await isValidBypass(token, 'team-password-2')).toBe(false);
  });

  it('rejects an expired token', async () => {
    const token = await bypassToken(PASSWORD, Date.now() - 1000);
    expect(await isValidBypass(token, PASSWORD)).toBe(false);
  });

  it('rejects a token whose expiry was edited to buy more time', async () => {
    const exp = Date.now() + hour;
    const token = await bypassToken(PASSWORD, exp);
    const forged = `${exp + 10 * hour}.${token.split('.')[1]}`;
    expect(await isValidBypass(forged, PASSWORD)).toBe(false);
  });

  it('rejects a tampered signature, junk, and a missing cookie or password', async () => {
    const exp = Date.now() + hour;
    const token = await bypassToken(PASSWORD, exp);
    expect(await isValidBypass(`${exp}.${'0'.repeat(64)}`, PASSWORD)).toBe(false);
    expect(await isValidBypass('not-a-token', PASSWORD)).toBe(false);
    expect(await isValidBypass('', PASSWORD)).toBe(false);
    expect(await isValidBypass(undefined, PASSWORD)).toBe(false);
    // No password configured: no cookie can unlock the site.
    expect(await isValidBypass(token, null)).toBe(false);
  });
});

describe('retryAfter', () => {
  const cfg = { message: '', formsOpen: true, on: true };

  it('counts the seconds to the expected return time', () => {
    const until = new Date(Date.now() + hour).toISOString();
    expect(retryAfter({ ...cfg, until })).toBeGreaterThan(3500);
    expect(retryAfter({ ...cfg, until })).toBeLessThanOrEqual(3600);
  });

  it('falls back to half an hour with no time, or one already past', () => {
    expect(retryAfter({ ...cfg, until: null })).toBe(1800);
    expect(retryAfter({ ...cfg, until: new Date(Date.now() - hour).toISOString() })).toBe(1800);
  });
});
