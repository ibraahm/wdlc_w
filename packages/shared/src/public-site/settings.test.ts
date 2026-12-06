import { describe, expect, it } from 'vitest';
import {
  ANNOUNCEMENT_BLANK,
  ANNOUNCEMENT_MAX_LENGTH,
  FEATURE_DEFAULTS,
  MAX_ANNOUNCEMENTS,
  SEND_MONEY_DEFAULTS,
  announcementShows,
  decodeSetting,
  readAnnouncements,
  safeAnnouncementUrl,
  settingFlag,
} from './settings';

// A value as the backend stores it, and as an older admin save stored it.
const stored = (value: unknown) => JSON.stringify(value);
const storedTwice = (value: unknown) => JSON.stringify(JSON.stringify(value));

describe('decodeSetting', () => {
  it('decodes JSON values', () => {
    expect(decodeSetting(stored(true))).toBe(true);
    expect(decodeSetting(stored(30))).toBe(30);
    expect(decodeSetting(stored('Back soon'))).toBe('Back soon');
    expect(decodeSetting(stored([{ text: 'Notice' }]))).toEqual([{ text: 'Notice' }]);
  });

  it('unwraps a value that was JSON-encoded twice', () => {
    expect(decodeSetting(storedTwice(false))).toBe(false);
    expect(decodeSetting(storedTwice([{ text: 'Notice' }]))).toEqual([{ text: 'Notice' }]);
    expect(decodeSetting(storedTwice('Back soon'))).toBe('Back soon');
  });

  it('returns raw text from old seeds as it is', () => {
    expect(decodeSetting('Back soon')).toBe('Back soon');
    expect(decodeSetting('')).toBe('');
  });

  it('stops after two layers', () => {
    expect(decodeSetting(JSON.stringify(storedTwice(true)))).toBe('true');
  });
});

describe('settingFlag', () => {
  it.each([
    [true, true],
    [false, false],
    ['true', true],
    ['false', false],
    [' TRUE ', true],
    ['False', false],
  ])('reads %j as %j whatever the default', (value, expected) => {
    expect(settingFlag(value, true)).toBe(expected);
    expect(settingFlag(value, false)).toBe(expected);
  });

  it.each([undefined, null, '', 'yes', 'on', 1, 0, 'maybe', {}, []])('falls back to the default for %j', (value) => {
    expect(settingFlag(value, true)).toBe(true);
    expect(settingFlag(value, false)).toBe(false);
  });
});

describe('a stored switch reads the same however it was saved', () => {
  it.each([true, false])('%j', (value) => {
    for (const raw of [stored(value), storedTwice(value), stored(String(value)), String(value)]) {
      expect(settingFlag(decodeSetting(raw), !value), raw).toBe(value);
    }
  });

  it('Send Money and the features stay on for a row that is not a boolean', () => {
    const garbage = decodeSetting(stored('enabled'));
    expect(settingFlag(garbage, SEND_MONEY_DEFAULTS.enabled)).toBe(true);
    expect(settingFlag(garbage, FEATURE_DEFAULTS['feature.trustPage'])).toBe(true);
  });
});

describe('readAnnouncements', () => {
  const one = { enabled: true, message: 'Holiday hours', placement: 'popup', variant: 'alert' };

  it('reads the list, and the older single row when there is no list', () => {
    expect(readAnnouncements([one])[0]).toMatchObject({ enabled: true, message: 'Holiday hours', placement: 'popup', variant: 'alert' });
    expect(readAnnouncements(null, one)).toHaveLength(1);
    expect(readAnnouncements(null, null)).toEqual([]);
    // A list wins, even an empty one: it is what the console writes now.
    expect(readAnnouncements([], one)).toEqual([]);
  });

  it('never returns more than the slots the console edits', () => {
    expect(readAnnouncements(Array.from({ length: 9 }, () => one))).toHaveLength(MAX_ANNOUNCEMENTS);
  });

  it('falls back to safe values for anything unexpected', () => {
    const [a] = readAnnouncements([{ enabled: 'true', placement: 'everywhere', variant: 'chartreuse', title: 42 }]);
    expect(a).toMatchObject({ enabled: true, placement: 'bar', variant: 'info', title: '', message: '' });
    // A row that is not an object at all still yields a blank notice.
    expect(readAnnouncements([null, 7])).toEqual([ANNOUNCEMENT_BLANK, ANNOUNCEMENT_BLANK]);
  });

  it('trims and clamps the text it stores', () => {
    const [a] = readAnnouncements([{ message: `  ${'m'.repeat(400)}  `, title: '  Notice  ' }]);
    expect(a.title).toBe('Notice');
    expect(a.message).toHaveLength(ANNOUNCEMENT_MAX_LENGTH.message);
  });
});

describe('announcementShows', () => {
  const base = { ...ANNOUNCEMENT_BLANK, enabled: true, message: 'Hello' };

  it('needs the switch on and a message', () => {
    expect(announcementShows(base, 'bar')).toBe(true);
    expect(announcementShows({ ...base, enabled: false }, 'bar')).toBe(false);
    expect(announcementShows({ ...base, message: '' }, 'bar')).toBe(false);
  });

  it('matches the placement, and "both" matches either', () => {
    expect(announcementShows({ ...base, placement: 'bar' }, 'popup')).toBe(false);
    expect(announcementShows({ ...base, placement: 'popup' }, 'bar')).toBe(false);
    for (const where of ['bar', 'popup'] as const) {
      expect(announcementShows({ ...base, placement: 'both' }, where)).toBe(true);
    }
  });
});

describe('safeAnnouncementUrl', () => {
  it('keeps http(s), site-relative, mailto and tel links', () => {
    expect(safeAnnouncementUrl('https://example.com/a')).toBe('https://example.com/a');
    expect(safeAnnouncementUrl('/us/support/contact')).toBe('/us/support/contact');
    expect(safeAnnouncementUrl('mailto:info@example.com')).toBe('mailto:info@example.com');
    expect(safeAnnouncementUrl('tel:8009397185')).toBe('tel:8009397185');
  });

  it('drops anything that would run or smuggle code', () => {
    for (const bad of ['javascript:alert(1)', 'JavaScript:alert(1)', ' data:text/html,<script>', 'vbscript:x', '//evil.example.com']) {
      expect(safeAnnouncementUrl(bad), bad).toBe('');
    }
    expect(safeAnnouncementUrl(undefined)).toBe('');
  });

  it('requires a real http(s) source for an image', () => {
    expect(safeAnnouncementUrl('https://cdn.example.com/a.png', { httpOnly: true })).toBe('https://cdn.example.com/a.png');
    for (const bad of ['/local.png', 'mailto:a@b.c', 'javascript:alert(1)']) {
      expect(safeAnnouncementUrl(bad, { httpOnly: true }), bad).toBe('');
    }
  });

  it('is what readAnnouncements puts through, so a stored bad link never renders', () => {
    const [a] = readAnnouncements([{ link: 'javascript:alert(1)', imageUrl: '/not-remote.png' }]);
    expect(a.link).toBe('');
    expect(a.imageUrl).toBe('');
  });
});
