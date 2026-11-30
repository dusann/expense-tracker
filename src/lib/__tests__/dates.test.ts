import {
  assertMonthStartDay,
  formatDayMonth,
  ordinal,
  formatMonthLetter,
  formatShortDate,
  formatDayHeader,
  formatTime,
  formatMonthName,
  formatPeriodLabel,
  formatWhen,
  parseLocalIso,
  periodKeyFor,
  periodRange,
  shiftPeriod,
  toLocalIso,
} from '../dates';

// Local wall-clock dates: months are 1-based here for readability.
const at = (y: number, m: number, d: number, h = 0, min = 0, s = 0) =>
  new Date(y, m - 1, d, h, min, s);

describe('toLocalIso / parseLocalIso', () => {
  it('formats a local date-time without timezone', () => {
    expect(toLocalIso(at(2026, 3, 7, 9, 5, 2))).toBe('2026-03-07T09:05:02');
  });

  it('round-trips', () => {
    const date = at(2026, 11, 30, 14, 32, 0);
    expect(parseLocalIso(toLocalIso(date)).getTime()).toBe(date.getTime());
  });
});

describe('periodKeyFor', () => {
  it('uses the calendar month when the month starts on day 1', () => {
    expect(periodKeyFor(at(2026, 11, 1), 1)).toBe('2026-11');
    expect(periodKeyFor(at(2026, 11, 30, 23, 59, 59), 1)).toBe('2026-11');
    expect(periodKeyFor(at(2028, 2, 29), 1)).toBe('2028-02');
  });

  it('belongs to the previous period before the start day', () => {
    expect(periodKeyFor(at(2026, 11, 24, 23, 59, 59), 25)).toBe('2026-10');
    expect(periodKeyFor(at(2026, 11, 25), 25)).toBe('2026-11');
  });

  it('handles day 28 against short and long months', () => {
    expect(periodKeyFor(at(2026, 1, 31), 28)).toBe('2026-01');
    expect(periodKeyFor(at(2026, 2, 27), 28)).toBe('2026-01');
    expect(periodKeyFor(at(2026, 2, 28), 28)).toBe('2026-02');
    expect(periodKeyFor(at(2026, 3, 1), 28)).toBe('2026-02');
    expect(periodKeyFor(at(2026, 3, 31), 28)).toBe('2026-03');
  });

  it('rolls back across the year boundary', () => {
    expect(periodKeyFor(at(2027, 1, 5), 10)).toBe('2026-12');
  });
});

describe('periodRange', () => {
  it('spans the calendar month for start day 1', () => {
    expect(periodRange('2026-11', 1)).toEqual({
      start: '2026-11-01T00:00:00',
      end: '2026-12-01T00:00:00',
    });
    expect(periodRange('2026-12', 1)).toEqual({
      start: '2026-12-01T00:00:00',
      end: '2027-01-01T00:00:00',
    });
  });

  it('runs from day N to day N of the next month', () => {
    expect(periodRange('2026-02', 28)).toEqual({
      start: '2026-02-28T00:00:00',
      end: '2026-03-28T00:00:00',
    });
    expect(periodRange('2026-01', 28)).toEqual({
      start: '2026-01-28T00:00:00',
      end: '2026-02-28T00:00:00',
    });
  });

  it('agrees with periodKeyFor at the boundaries', () => {
    for (const day of [1, 15, 28]) {
      const { start, end } = periodRange('2026-02', day);
      expect(periodKeyFor(parseLocalIso(start), day)).toBe('2026-02');
      expect(periodKeyFor(parseLocalIso(end), day)).toBe('2026-03');
    }
  });

  it('rejects malformed keys', () => {
    expect(() => periodRange('2026-13', 1)).toThrow();
    expect(() => periodRange('2026-1', 1)).toThrow();
  });
});

describe('shiftPeriod', () => {
  it.each([
    ['2026-11', -1, '2026-10'],
    ['2026-11', 1, '2026-12'],
    ['2026-12', 1, '2027-01'],
    ['2026-01', -1, '2025-12'],
    ['2026-11', -12, '2025-11'],
    ['2026-11', 0, '2026-11'],
  ])('%s shifted by %i is %s', (key, delta, expected) => {
    expect(shiftPeriod(key, delta)).toBe(expected);
  });
});

describe('assertMonthStartDay', () => {
  it.each([0, 29, 31, 1.5, NaN])('rejects %p', (day) => {
    expect(() => assertMonthStartDay(day)).toThrow();
  });

  it.each([1, 28])('accepts %p', (day) => {
    expect(() => assertMonthStartDay(day)).not.toThrow();
  });
});

describe('labels', () => {
  const now = at(2026, 11, 30, 18, 0);

  it('names periods', () => {
    expect(formatPeriodLabel('2026-11', 'en-GB')).toBe('November 2026');
    expect(formatMonthName('2026-10', 'en-GB')).toBe('October');
  });

  it.each([
    ['2026-11-30T14:32:00', 'today', 'Today, 14:32'],
    ['2026-11-30T14:32:00', 'always', 'Today, 14:32'],
    ['2026-11-29T09:00:00', 'today', 'Yesterday'],
    ['2026-11-29T09:00:00', 'always', 'Yesterday, 09:00'],
    ['2026-11-28T09:00:00', 'today', '28 Nov'],
    ['2026-11-28T09:00:00', 'always', '28 Nov, 09:00'],
    ['2025-12-31T09:00:00', 'today', '31 Dec 2025'],
  ] as const)('formats %s (%s) as %p', (iso, withTime, expected) => {
    expect(formatWhen(iso, now, { withTime, locale: 'en-GB' })).toBe(expected);
  });

  it('knows yesterday across a month boundary', () => {
    expect(formatWhen('2026-11-30T23:00:00', at(2026, 12, 1, 8), { locale: 'en-GB' })).toBe(
      'Yesterday',
    );
  });
});

describe('entries labels', () => {
  const now = at(2026, 11, 30, 18, 0);

  it('formats a time alone', () => {
    expect(formatTime('2026-11-29T09:15:00', 'en-GB')).toBe('09:15');
  });

  it.each([
    ['2026-11-30', 'Today'],
    ['2026-11-29', 'Yesterday'],
    ['2026-11-28', 'Sat 28 Nov'],
    ['2025-12-31', 'Wed, 31 Dec 2025'],
  ])('titles %s as %p', (day, expected) => {
    expect(formatDayHeader(day, now, 'en-GB')).toBe(expected);
  });
});

describe('chart labels', () => {
  it('formats axis days and month letters', () => {
    expect(formatShortDate('2026-11-01', 'en-US')).toBe('Nov 1');
    expect(formatMonthLetter('2026-11', 'en-US')).toBe('N');
  });
});

describe('recurring labels', () => {
  it.each([
    [1, '1st'],
    [2, '2nd'],
    [3, '3rd'],
    [4, '4th'],
    [11, '11th'],
    [12, '12th'],
    [13, '13th'],
    [21, '21st'],
    [22, '22nd'],
    [28, '28th'],
  ])('ordinal(%p) is %p', (n, expected) => {
    expect(ordinal(n)).toBe(expected);
  });

  it('formats a day and month', () => {
    expect(formatDayMonth('2026-12-01T00:00:00', 'en-GB')).toBe('1 December');
  });
});
