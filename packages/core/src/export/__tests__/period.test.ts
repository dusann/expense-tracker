import { resolveExport } from '../period';

const NOW = new Date(2026, 10, 30, 18, 0);

describe('resolveExport', () => {
  it('names a month export after the period', () => {
    expect(resolveExport({ kind: 'month' }, 1, NOW, null, 'en-GB')).toEqual({
      range: { start: '2026-11-01T00:00:00', end: '2026-12-01T00:00:00' },
      label: 'November 2026',
      fileName: 'expenses_2026-11.xlsx',
      days: 30,
      months: ['2026-11'],
    });
  });

  it('counts days so far in the running month', () => {
    expect(resolveExport({ kind: 'month' }, 1, new Date(2026, 10, 3, 9), null).days).toBe(3);
  });

  it('covers a custom range inclusively, in either order', () => {
    const r = resolveExport(
      { kind: 'range', from: '2026-11-30', to: '2026-10-15' },
      1,
      NOW,
      null,
      'en-GB',
    );
    expect(r).toEqual({
      range: { start: '2026-10-15T00:00:00', end: '2026-12-01T00:00:00' },
      label: '15 Oct 2026 – 30 Nov 2026',
      fileName: 'expenses_2026-10-15_2026-11-30.xlsx',
      days: 47,
      months: ['2026-10', '2026-11'],
    });
  });

  it('covers all time from the first expense to today', () => {
    const r = resolveExport({ kind: 'all' }, 1, NOW, '2026-01-01', 'en-GB');
    expect(r.fileName).toBe('expenses_2026-01-01_2026-11-30.xlsx');
    expect(r.label).toBe('All time · 1 Jan 2026 – 30 Nov 2026');
    expect(r.months).toHaveLength(11);
    expect(r.days).toBe(334);
  });

  it('labels the period in Serbian', () => {
    expect(resolveExport({ kind: 'all' }, 1, NOW, '2026-01-01', 'sr-Latn-RS').label).toMatch(
      /^Sve vreme · 1\. jan\.? 2026\.? – 30\. nov\.? 2026\.?$/,
    );
    expect(resolveExport({ kind: 'month' }, 1, NOW, null, 'sr-Latn-RS').label).toMatch(
      /^novembar 2026/,
    );
  });

  it('uses month_start_day for the month export and monthly rows', () => {
    const r = resolveExport({ kind: 'month' }, 25, NOW, null);
    expect(r.range.start).toBe('2026-11-25T00:00:00');
    expect(r.days).toBe(6);
  });
});
