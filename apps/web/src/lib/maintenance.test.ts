import { describe, expect, it } from 'vitest';
import { bypassToken, constantTimeEqual, isValidBypass, maintenanceHtml } from './maintenance';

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

describe('the notice page', () => {
  const render = (over: Parameters<typeof maintenanceHtml>[0] extends infer T ? Partial<T> : never = {}) =>
    maintenanceHtml({ canUnlock: false, next: '/us', config: { message: 'Back soon.', formsOpen: true }, ...over });

  it('escapes the admin-written message, so it cannot inject markup', () => {
    const html = render({ config: { message: '<script>alert(1)</script>', formsOpen: true } });
    expect(html).not.toContain('<script>alert(1)');
    expect(html).toContain('&#60;script&#62;');
  });

  it('escapes the return path in the unlock form', () => {
    const html = render({ canUnlock: true, next: '/us"><b>x' });
    expect(html).not.toContain('"><b>x');
    expect(html).toContain('name="next"');
  });

  it('offers the still-open forms only while they are open', () => {
    expect(render()).toContain('Become an agent');
    expect(render({ config: { message: 'Back soon.', formsOpen: false } })).not.toContain('Become an agent');
  });

  it('shows the unlock form only when a password is set, and never in a preview', () => {
    expect(render({ canUnlock: true })).toContain('type="password"');
    expect(render({ canUnlock: false })).not.toContain('type="password"');
    expect(render({ canUnlock: true, preview: true })).not.toContain('type="password"');
    expect(render({ canUnlock: true, preview: true })).toContain('Preview');
  });

  it('keeps crawlers away', () => {
    expect(render()).toContain('name="robots" content="noindex"');
  });
});
