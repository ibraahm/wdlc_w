import { describe, expect, it } from 'vitest';
import { toCsv } from './csv';

describe('toCsv', () => {
  it('joins plain cells with commas and rows with newlines, header first', () => {
    expect(toCsv(['Time', 'Actor'], [['t1', 'Ayaan'], ['t2', 'Bilal']])).toBe('Time,Actor\nt1,Ayaan\nt2,Bilal');
  });

  it('quotes a cell containing a comma, a quote or a line break, doubling quotes', () => {
    expect(toCsv(['a'], [['Hodan, Inc.']])).toBe('a\n"Hodan, Inc."');
    expect(toCsv(['a'], [['say "hi"']])).toBe('a\n"say ""hi"""');
    expect(toCsv(['a'], [['line 1\nline 2']])).toBe('a\n"line 1\nline 2"');
  });

  it('keeps a quoted cell from splitting its row', () => {
    const lines = toCsv(['a', 'b'], [['x,y', 'z']]).split('\n');
    expect(lines[1]).toBe('"x,y",z');
  });

  it('writes empty cells for missing values and plain text for numbers and booleans', () => {
    expect(toCsv(['a', 'b', 'c', 'd'], [[null, undefined, 0, false]])).toBe('a,b,c,d\n,,0,false');
  });

  it('quotes header cells by the same rule', () => {
    expect(toCsv(['Entity, ID'], [])).toBe('"Entity, ID"');
  });
});
