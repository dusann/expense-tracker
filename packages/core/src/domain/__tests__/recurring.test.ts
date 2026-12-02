import { MAX_BACKFILL, periodsToGenerate, planRecurring, type TemplateItem } from '../recurring';

describe('periodsToGenerate', () => {
  it('generates only the current period on first launch', () => {
    expect(periodsToGenerate(null, '2026-11')).toEqual(['2026-11']);
  });

  it('does nothing when the current period is already generated (rerun)', () => {
    expect(periodsToGenerate('2026-11', '2026-11')).toEqual([]);
  });

  it('does nothing if the clock went back', () => {
    expect(periodsToGenerate('2026-12', '2026-11')).toEqual([]);
  });

  it('back-fills missed periods across the year boundary', () => {
    expect(periodsToGenerate('2026-11', '2027-02')).toEqual(['2026-12', '2027-01', '2027-02']);
  });

  it('back-fills at most 12 periods, the most recent ones', () => {
    const periods = periodsToGenerate('2024-01', '2026-11');
    expect(periods).toHaveLength(MAX_BACKFILL);
    expect(periods[0]).toBe('2025-12');
    expect(periods.at(-1)).toBe('2026-11');
  });
});

describe('planRecurring', () => {
  const items: TemplateItem[] = [
    { id: 'el', name: 'Electricity', defaultAmountMinor: 300000, categoryId: 'util', active: true },
    { id: 'tax', name: 'Tax', defaultAmountMinor: null, categoryId: 'tax', active: true },
    { id: 'gym', name: 'Gym', defaultAmountMinor: 0, categoryId: 'fit', active: false },
  ];

  it('adds active items at the period start: fixed confirmed, varies needs an amount', () => {
    expect(planRecurring(items, ['2026-11'], 1)).toEqual([
      {
        recurringId: 'el',
        recurringMonth: '2026-11',
        categoryId: 'util',
        note: 'Electricity',
        amountMinor: 300000,
        status: 'confirmed',
        spentAt: '2026-11-01T00:00:00',
      },
      {
        recurringId: 'tax',
        recurringMonth: '2026-11',
        categoryId: 'tax',
        note: 'Tax',
        amountMinor: 0,
        status: 'needs_amount',
        spentAt: '2026-11-01T00:00:00',
      },
    ]);
  });

  it('dates entries on day N when the month starts on N', () => {
    expect(planRecurring(items, ['2026-11'], 25)[0]?.spentAt).toBe('2026-11-25T00:00:00');
  });

  it('plans every period for every active item', () => {
    expect(planRecurring(items, ['2026-10', '2026-11'], 1)).toHaveLength(4);
  });
});
