import { describe, expect, it } from 'vitest';
import { isBranchCode, isUsPhone, isUsZip, usPhoneDigits } from './validation';

describe('isBranchCode', () => {
  it('accepts six lowercase letters or digits', () => {
    expect(isBranchCode('uswdlc')).toBe(true);
    expect(isBranchCode('ab12cd')).toBe(true);
  });

  it.each(['USWDLC', 'uswdl', 'uswdlcx', 'us-wdl', ' uswdlc', 'uswdlc\n', ''])('rejects %j', (value) => {
    expect(isBranchCode(value)).toBe(false);
  });
});

describe('usPhoneDigits', () => {
  it('strips punctuation and the +1 country code', () => {
    expect(usPhoneDigits('+1 (404) 555-0100')).toBe('4045550100');
    expect(usPhoneDigits('1-404-555-0100')).toBe('4045550100');
    expect(usPhoneDigits('404.555.0100')).toBe('4045550100');
  });

  it('keeps a leading 1 that is part of a ten-digit number', () => {
    expect(usPhoneDigits('1045550100')).toBe('1045550100');
  });

  it('leaves incomplete and over-long input as its digits', () => {
    expect(usPhoneDigits('1404555')).toBe('1404555');
    expect(usPhoneDigits('140455501009')).toBe('140455501009');
    expect(usPhoneDigits(null)).toBe('');
    expect(usPhoneDigits(undefined)).toBe('');
  });
});

describe('isUsPhone', () => {
  it('accepts ten digits whose area code and exchange start with 2-9', () => {
    expect(isUsPhone('4045550100')).toBe(true);
  });

  it.each([
    ['area code starting with 1', '1045550100'],
    ['area code starting with 0', '0045550100'],
    ['exchange starting with 1', '4041550100'],
    ['nine digits', '404555010'],
    ['eleven digits', '14045550100'],
    ['punctuation', '404-555-0100'],
  ])('rejects %s', (_why, digits) => {
    expect(isUsPhone(digits)).toBe(false);
  });
});

describe('isUsZip', () => {
  it('accepts ZIP and ZIP+4', () => {
    expect(isUsZip('30301')).toBe(true);
    expect(isUsZip('30301-1234')).toBe(true);
  });

  it.each(['3030', '303011', '30301-12', '30301 1234', 'ABCDE', ''])('rejects %j', (value) => {
    expect(isUsZip(value)).toBe(false);
  });
});
