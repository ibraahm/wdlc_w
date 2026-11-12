import { describe, expect, it } from 'vitest';
import { editableSetting, settingFlag, settingJson, settingText } from './codec';

const row = (key: string, value: string) => ({ key, value });

describe('reading setting rows', () => {
  const rows = [
    row('maintenanceMode', 'true'),
    row('twice', JSON.stringify('false')),
    row('junk', JSON.stringify('enabled')),
    row('message', JSON.stringify('Back at 3 PM')),
    row('announcements', JSON.stringify(JSON.stringify([{ text: 'Notice' }]))),
  ];

  it('reads a switch, falling back to the default for a missing or unreadable row', () => {
    expect(settingFlag(rows, 'maintenanceMode', false)).toBe(true);
    expect(settingFlag(rows, 'twice', true)).toBe(false);
    expect(settingFlag(rows, 'junk', false)).toBe(false);
    expect(settingFlag(rows, 'junk', true)).toBe(true);
    expect(settingFlag(rows, 'missing', true)).toBe(true);
  });

  it('reads text, and the fallback for a missing row or a non-text value', () => {
    expect(settingText(rows, 'message')).toBe('Back at 3 PM');
    expect(settingText(rows, 'missing', 'fallback')).toBe('fallback');
    expect(settingText(rows, 'maintenanceMode', 'fallback')).toBe('fallback');
  });

  it('reads a structured value saved twice-encoded', () => {
    expect(settingJson(rows, 'announcements')).toEqual([{ text: 'Notice' }]);
  });
});

describe('editableSetting', () => {
  it('edits a stored string as plain text and re-encodes it on save', () => {
    const editor = editableSetting(JSON.stringify('Back at 3 PM'));
    expect(editor.text).toBe('Back at 3 PM');
    expect(editor.encode('Back at "4" PM')).toBe(JSON.stringify('Back at "4" PM'));
  });

  it.each(['30', 'true', '{"a":1}', 'raw seed text'])('edits %j raw and saves it unchanged', (raw) => {
    const editor = editableSetting(raw);
    expect(editor.text).toBe(raw);
    expect(editor.encode(raw)).toBe(raw);
  });
});
