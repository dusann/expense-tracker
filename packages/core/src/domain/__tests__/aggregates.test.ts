import { periodRange } from '../../lib/dates';

import {
  comparisonRanges,
  dailySeries,
  historyPeriods,
  lastPeriods,
  monthlyAverage,
  percentChange,
  percentShares,
} from '../aggregates';

describe('comparisonRanges', () => {
  it('compares the running month with the same point of the previous one', () => {
    const r = comparisonRanges('2026-11', 1, new Date(2026, 10, 30, 14, 32, 0));
    expect(r).toEqual({
      current: { start: '2026-11-01T00:00:00', end: '2026-11-30T14:32:01' },
      previous: { start: '2026-10-01T00:00:00', end: '2026-10-30T14:32:01' },
      previousKey: '2026-10',
      partial: true,
    });
  });

  it('caps the previous range at its end when it is shorter', () => {
    const r = comparisonRanges('2026-03', 1, new Date(2026, 2, 31, 12, 0, 0));
    expect(r.previous).toEqual({ start: '2026-02-01T00:00:00', end: '2026-03-01T00:00:00' });
  });

  it('compares past months in full', () => {
    const r = comparisonRanges('2026-10', 1, new Date(2026, 10, 30, 14, 32, 0));
    expect(r).toEqual({
      current: { start: '2026-10-01T00:00:00', end: '2026-11-01T00:00:00' },
      previous: { start: '2026-09-01T00:00:00', end: '2026-10-01T00:00:00' },
      previousKey: '2026-09',
      partial: false,
    });
  });

  it('respects month_start_day', () => {
    const r = comparisonRanges('2026-11', 25, new Date(2026, 10, 27, 0, 0, 0));
    expect(r.current.start).toBe('2026-11-25T00:00:00');
    expect(r.previous).toEqual({ start: '2026-10-25T00:00:00', end: '2026-10-27T00:00:01' });
  });
});

describe('percentChange', () => {
  it.each([
    [95, 100, -5],
    [130, 100, 30],
    [100, 100, 0],
    [1, 3, -67],
    [100, 0, null],
  ])('%p vs %p is %p', (current, previous, expected) => {
    expect(percentChange(current, previous)).toBe(expected);
  });
});

describe('percentShares', () => {
  it('matches the design and always sums to 100', () => {
    const shares = percentShares([39500, 34200, 29500, 14000, 8000, 5000]);
    expect(shares).toEqual([30, 26, 23, 11, 6, 4]);
  });

  it.each([[[1, 1, 1]], [[1, 2]], [[999, 1]], [[5]]])('sums %p to 100', (values) => {
    expect(percentShares(values).reduce((a, b) => a + b, 0)).toBe(100);
  });

  it('is all zeros for no spending', () => {
    expect(percentShares([0, 0])).toEqual([0, 0]);
  });
});

describe('dailySeries', () => {
  const totals = [
    { day: '2026-11-01', totalMinor: 500 },
    { day: '2026-11-30', totalMinor: 700 },
  ];

  it('runs from the period start to today, filling gaps with 0', () => {
    const bars = dailySeries(periodRange('2026-11', 1), totals, new Date(2026, 10, 30, 18));
    expect(bars).toHaveLength(30);
    expect(bars[0]).toEqual({ day: '2026-11-01', totalMinor: 500, isToday: false });
    expect(bars[1]).toEqual({ day: '2026-11-02', totalMinor: 0, isToday: false });
    expect(bars[29]).toEqual({ day: '2026-11-30', totalMinor: 700, isToday: true });
  });

  it('covers a whole past period, also with month_start_day', () => {
    expect(dailySeries(periodRange('2026-10', 1), [], new Date(2026, 10, 30))).toHaveLength(31);
    const shifted = dailySeries(periodRange('2026-02', 28), [], new Date(2026, 10, 30));
    expect(shifted[0]?.day).toBe('2026-02-28');
    expect(shifted.at(-1)?.day).toBe('2026-03-27');
  });

  it('survives the DST change', () => {
    const bars = dailySeries(periodRange('2026-10', 1), [], new Date(2026, 10, 30));
    expect(new Set(bars.map((b) => b.day)).size).toBe(31);
  });
});

describe('historyPeriods', () => {
  it('covers January to the running month for this year', () => {
    expect(historyPeriods('year', '2026-03', '2024-07')).toEqual(['2026-01', '2026-02', '2026-03']);
    expect(historyPeriods('year', '2026-01', null)).toEqual(['2026-01']);
  });

  it('starts at the first month with data for all time, across years', () => {
    expect(historyPeriods('all', '2026-02', '2025-11')).toEqual([
      '2025-11',
      '2025-12',
      '2026-01',
      '2026-02',
    ]);
    expect(historyPeriods('all', '2026-02', null)).toEqual(['2026-02']);
    expect(historyPeriods('all', '2026-02', '2026-05')).toEqual(['2026-02']); // future-dated only
  });
});

describe('lastPeriods', () => {
  it('lists 12 months oldest first', () => {
    expect(lastPeriods('2026-11', 12)).toEqual([
      '2025-12',
      '2026-01',
      '2026-02',
      '2026-03',
      '2026-04',
      '2026-05',
      '2026-06',
      '2026-07',
      '2026-08',
      '2026-09',
      '2026-10',
      '2026-11',
    ]);
  });
});

describe('monthlyAverage', () => {
  const m = (key: string, totalMinor: number) => ({ key, totalMinor });

  it('averages completed months from the first month with data', () => {
    const months = [m('2026-08', 0), m('2026-09', 100), m('2026-10', 0), m('2026-11', 999)];
    expect(monthlyAverage(months, '2026-11')).toBe(50); // (100 + 0) / 2
  });

  it('uses the running month when nothing is complete', () => {
    expect(monthlyAverage([m('2026-10', 0), m('2026-11', 300)], '2026-11')).toBe(300);
  });

  it('is null without data', () => {
    expect(monthlyAverage([m('2026-11', 0)], '2026-11')).toBeNull();
  });
});
