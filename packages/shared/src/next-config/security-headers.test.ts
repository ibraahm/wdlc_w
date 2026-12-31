import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import adminConfig from '../../../../apps/admin/next.config.mjs';
import webConfig from '../../../../apps/web/next.config.mjs';
import { securityHeaders } from './security-headers.mjs';
import { CANVAS_PATH } from '../pages/canvas';

type HeaderRule = { source: string; headers: { key: string; value: string }[] };

const asRecord = (rule: HeaderRule): Record<string, string> => Object.fromEntries(rule.headers.map((h) => [h.key, h.value]));

/** The headers on every page (bar the one page that may be framed, when there is one). */
async function headersOf(config: { headers?: () => Promise<HeaderRule[]> }): Promise<Record<string, string>> {
  const [rule] = await config.headers!();
  expect(rule.source).toMatch(/^\/\(.*\.\*\)$/);
  return asRecord(rule);
}

const directive = (csp: string, name: string) =>
  csp.split('; ').find((d) => d.startsWith(`${name} `))?.split(' ').slice(1) ?? [];

// Neither URL is set unless a test sets it, whatever the machine's environment says.
beforeEach(() => {
  vi.stubEnv('ADMIN_URL', '');
  vi.stubEnv('NEXT_PUBLIC_WEB_URL', '');
});
afterEach(() => vi.unstubAllEnvs());

describe.each([
  ['admin', adminConfig],
  ['web', webConfig],
])('%s response headers', (_app, config) => {
  it('sends HSTS in production and not in development', async () => {
    vi.stubEnv('NODE_ENV', 'production');
    expect((await headersOf(config))['Strict-Transport-Security']).toBe('max-age=63072000; includeSubDomains');
    vi.stubEnv('NODE_ENV', 'development');
    expect(await headersOf(config)).not.toHaveProperty('Strict-Transport-Security');
  });

  it("allows 'unsafe-eval' only in development", async () => {
    vi.stubEnv('NODE_ENV', 'production');
    expect(directive((await headersOf(config))['Content-Security-Policy'], 'script-src')).not.toContain("'unsafe-eval'");
    vi.stubEnv('NODE_ENV', 'development');
    expect(directive((await headersOf(config))['Content-Security-Policy'], 'script-src')).toContain("'unsafe-eval'");
  });

  it('forbids framing and sniffing', async () => {
    const headers = await headersOf(config);
    expect(headers['X-Frame-Options']).toBe('DENY');
    expect(headers['X-Content-Type-Options']).toBe('nosniff');
    expect(headers['Content-Security-Policy']).toContain("frame-ancestors 'none'");
  });
});

describe('what differs between the apps', () => {
  it('neither app loads a third-party script', async () => {
    vi.stubEnv('NODE_ENV', 'production');
    for (const config of [adminConfig, webConfig]) {
      expect(directive((await headersOf(config))['Content-Security-Policy'], 'script-src')).toEqual(["'self'", "'unsafe-inline'"]);
    }
  });

  it('both apps serve their own fonts and styles', async () => {
    for (const config of [adminConfig, webConfig]) {
      const csp = (await headersOf(config))['Content-Security-Policy'];
      expect(directive(csp, 'font-src')).toEqual(["'self'"]);
      expect(directive(csp, 'style-src')).toEqual(["'self'", "'unsafe-inline'"]);
    }
  });

  it('only the website may frame Google Maps and fetch map tiles', async () => {
    const admin = (await headersOf(adminConfig))['Content-Security-Policy'];
    const web = (await headersOf(webConfig))['Content-Security-Policy'];
    expect(directive(web, 'frame-src')).toContain('https://www.google.com');
    expect(directive(web, 'connect-src')).toContain('https://*.tile.openstreetmap.org');
    expect(directive(admin, 'connect-src')).toEqual(["'self'"]);
    expect(directive(admin, 'frame-src')).toEqual(["'self'"]);
  });
});

describe('securityHeaders', () => {
  it("puts each extra origin after 'self' in its own directive and nowhere else", () => {
    const [{ headers }] = securityHeaders({ fontSrc: ['https://fonts.example'] });
    const csp = headers.find((h) => h.key === 'Content-Security-Policy')!.value;
    expect(directive(csp, 'font-src')).toEqual(["'self'", 'https://fonts.example']);
    expect(csp.match(/fonts\.example/g)).toHaveLength(1);
    expect(directive(csp, 'connect-src')).toEqual(["'self'"]);
    expect(directive(csp, 'frame-src')).toEqual(["'self'"]);
  });
});

describe("the page builder's live preview", () => {
  const ADMIN = 'https://admin.example.com';

  it('lets the admin console, and nothing else, frame the canvas page of the website', async () => {
    vi.stubEnv('ADMIN_URL', `${ADMIN}/`);
    const [everything, canvas] = await webConfig.headers!();
    const framed = asRecord(canvas);
    expect(canvas.source).toBe(CANVAS_PATH);
    expect(directive(framed['Content-Security-Policy'], 'frame-ancestors')).toEqual([ADMIN]);
    expect(framed).not.toHaveProperty('X-Frame-Options');
    expect(framed['X-Content-Type-Options']).toBe('nosniff');

    // Every other page still refuses framing, and the rule for them skips only the canvas.
    const others = new RegExp(`^${everything.source.replace('/(', '/(?:')}$`);
    expect(others.test(CANVAS_PATH)).toBe(false);
    for (const path of ['/', '/us', `${CANVAS_PATH}/x`, `${CANVAS_PATH}-2`, '/us/builder-canvas']) expect(others.test(path), path).toBe(true);
    expect(asRecord(everything)['X-Frame-Options']).toBe('DENY');
    expect(asRecord(everything)['Content-Security-Policy']).toContain("frame-ancestors 'none'");
  });

  it('leaves the whole website unframeable while ADMIN_URL is not set', async () => {
    const rules = await webConfig.headers!();
    expect(rules.filter((r) => r.headers.some((h) => h.key === 'Content-Security-Policy'))).toHaveLength(1);
    expect(rules[0].source).toBe('/(.*)');
  });

  it('lets the console frame the website, and only once it knows its address', async () => {
    expect(directive((await headersOf(adminConfig))['Content-Security-Policy'], 'frame-src')).toEqual(["'self'"]);
    vi.stubEnv('NEXT_PUBLIC_WEB_URL', 'https://www.example.com/us');
    expect(directive((await headersOf(adminConfig))['Content-Security-Policy'], 'frame-src')).toEqual(["'self'", 'https://www.example.com']);
  });
});
