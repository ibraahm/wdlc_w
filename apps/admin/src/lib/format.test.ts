import { afterEach, describe, expect, it, vi } from 'vitest';
import { formatDate, formatDateOnly, timeAgo, todayIso } from './format';

afterEach(() => vi.useRealTimers());

describe('formatDateOnly', () => {
  it('runs in a zone behind UTC, where a naive reading shows the previous day', () => {
    expect(new Date('2026-01-05T00:00:00Z').getTimezoneOffset()).toBeGreaterThan(0);
    expect(formatDate('2026-01-05T00:00:00.000Z')).toBe('Jan 4, 2026');
  });

  it('shows the stored calendar day whatever the time zone', () => {
    expect(formatDateOnly('2026-01-05T00:00:00.000Z')).toBe('Jan 5, 2026');
    expect(formatDateOnly('2026-01-05')).toBe('Jan 5, 2026');
    expect(formatDateOnly('2026-03-01T00:00:00.000Z')).toBe('Mar 1, 2026');
    expect(formatDateOnly('2025-12-31T00:00:00.000Z')).toBe('Dec 31, 2025');
  });

  it('has nothing to show for a missing date', () => {
    expect(formatDateOnly(null)).toBeNull();
    expect(formatDateOnly('')).toBeNull();
  });
});

describe('todayIso', () => {
  it('is the UTC date, even when the local date is still the day before', () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date('2026-01-05T02:00:00Z'));
    expect(new Date().getDate()).toBe(4);
    expect(todayIso()).toBe('2026-01-05');
  });
});

describe('timeAgo', () => {
  it.each([
    [30_000, 'just now'],
    [5 * 60_000, '5m ago'],
    [59 * 60_000, '59m ago'],
    [60 * 60_000, '1h ago'],
    [23 * 3_600_000, '23h ago'],
    [24 * 3_600_000, '1d ago'],
    [9 * 24 * 3_600_000, '9d ago'],
  ])('%i ms -> %s', (elapsed, expected) => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date('2026-06-01T12:00:00Z'));
    expect(timeAgo(new Date(Date.now() - elapsed).toISOString())).toBe(expected);
  });
});
