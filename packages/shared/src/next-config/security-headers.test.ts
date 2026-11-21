import { afterEach, describe, expect, it, vi } from 'vitest';
import adminConfig from '../../../../apps/admin/next.config.mjs';
import webConfig from '../../../../apps/web/next.config.mjs';
import { securityHeaders } from './security-headers.mjs';

type HeaderRule = { source: string; headers: { key: string; value: string }[] };

async function headersOf(config: { headers?: () => Promise<HeaderRule[]> }): Promise<Record<string, string>> {
  const [rule] = await config.headers!();
  expect(rule.source).toBe('/(.*)');
  return Object.fromEntries(rule.headers.map((h) => [h.key, h.value]));
}

const directive = (csp: string, name: string) =>
  csp.split('; ').find((d) => d.startsWith(`${name} `))?.split(' ').slice(1) ?? [];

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

  it('only the admin loads its fonts from Google Fonts', async () => {
    const admin = (await headersOf(adminConfig))['Content-Security-Policy'];
    const web = (await headersOf(webConfig))['Content-Security-Policy'];
    expect(directive(admin, 'font-src')).toEqual(["'self'", 'https://fonts.gstatic.com']);
    expect(directive(web, 'font-src')).toEqual(["'self'"]);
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
