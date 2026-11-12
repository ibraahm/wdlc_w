import type { NextRequest } from 'next/server';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { clientIp, clientIpHeaders } from './client-ip';

const request = (headers: Record<string, string>, ip?: string) =>
  ({ headers: new Headers(headers), ip }) as unknown as NextRequest;

afterEach(() => vi.unstubAllEnvs());

describe('clientIp', () => {
  it('prefers X-Real-IP, which nginx overwrites with the TCP peer', () => {
    expect(clientIp(request({ 'x-real-ip': ' 203.0.113.9 ', 'x-forwarded-for': '198.51.100.1, 203.0.113.9' }))).toBe('203.0.113.9');
  });

  it('takes the last X-Forwarded-For hop, not the spoofable first one', () => {
    expect(clientIp(request({ 'x-forwarded-for': '1.1.1.1, 198.51.100.1 , 203.0.113.9' }))).toBe('203.0.113.9');
    expect(clientIp(request({ 'x-forwarded-for': '203.0.113.9, ' }))).toBe('203.0.113.9');
  });

  it('ignores Cloudflare headers unless TRUST_CF_HEADERS is exactly "true"', () => {
    const req = request({ 'cf-connecting-ip': '6.6.6.6', 'true-client-ip': '7.7.7.7', 'x-real-ip': '203.0.113.9' });
    expect(clientIp(req)).toBe('203.0.113.9');
    vi.stubEnv('TRUST_CF_HEADERS', '1');
    expect(clientIp(req)).toBe('203.0.113.9');
  });

  it('trusts Cloudflare headers first when TRUST_CF_HEADERS=true', () => {
    vi.stubEnv('TRUST_CF_HEADERS', 'true');
    expect(clientIp(request({ 'cf-connecting-ip': '6.6.6.6', 'x-real-ip': '203.0.113.9' }))).toBe('6.6.6.6');
    expect(clientIp(request({ 'true-client-ip': '7.7.7.7', 'x-real-ip': '203.0.113.9' }))).toBe('7.7.7.7');
    expect(clientIp(request({ 'x-real-ip': '203.0.113.9' }))).toBe('203.0.113.9');
  });

  it('falls back to the connection address, then to nothing', () => {
    expect(clientIp(request({}, '192.0.2.4'))).toBe('192.0.2.4');
    expect(clientIp(request({}))).toBe('');
  });
});

describe('clientIpHeaders', () => {
  it('forwards the derived address under both names, dropping what the client sent', () => {
    expect(clientIpHeaders(request({ 'x-forwarded-for': '1.1.1.1, 203.0.113.9' }))).toEqual({
      'x-forwarded-for': '203.0.113.9',
      'x-real-ip': '203.0.113.9',
    });
  });

  it('sends no headers when the address is unknown', () => {
    expect(clientIpHeaders(request({}))).toEqual({});
  });
});
