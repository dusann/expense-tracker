import { eq } from 'drizzle-orm';

import { periodRange } from '../../lib/dates';

import {
  addRecurring,
  deleteRecurring,
  generatedSummary,
  generateRecurring,
  getRecurring,
  recurringOverview,
  restoreRecurring,
  updateRecurring,
} from '../recurring';
import {
  getSetting,
  listCategories,
  listExpenses,
  periodTotal,
  setMonthStartDay,
  setSetting,
  updateExpense,
} from '../repository';
import { expenses } from '../schema';
import { seedWithSamples } from '../test-seed';
import { createTestDb } from '../test-db';
import type { Db } from '../types';

const RSD = (whole: number) => whole * 100;
const NOV_30 = new Date(2026, 10, 30, 18, 0, 0);
const DEC_2 = new Date(2026, 11, 2, 9, 0, 0);
const NOV = periodRange('2026-11', 1);

let db: Db;
let cat: Record<string, string>;

beforeEach(async () => {
  db = await createTestDb();
  seedWithSamples(db, NOV_30);
  cat = Object.fromEntries(listCategories(db).map((c) => [c.name, c.id]));
});

const generated = (period: string) =>
  db.select().from(expenses).where(eq(expenses.recurringMonth, period)).all();

describe('generateRecurring', () => {
  it('adds the seeded template once on first launch: 14.000 RSD + 2 that need an amount', () => {
    expect(generateRecurring(db, NOV_30)).toBe(6); // Gym is paused
    expect(periodTotal(db, NOV)).toBe(RSD(14000));
    const summary = generatedSummary(db, '2026-11');
    expect(summary.count).toBe(6);
    expect(summary.addedMinor).toBe(RSD(14000));
    expect(summary.needsAmount.map((n) => n.note)).toEqual(['Car maintenance', 'Tax']);
    expect(generated('2026-11').every((e) => e.spentAt === '2026-11-01T00:00:00')).toBe(true);
    expect(getSetting(db, 'last_generated_month')).toBe('2026-11');
  });

  it('is safe to rerun in the same month', () => {
    generateRecurring(db, NOV_30);
    expect(generateRecurring(db, NOV_30)).toBe(0);
    expect(generated('2026-11')).toHaveLength(6);
  });

  it('adds the next month exactly once when the month changes', () => {
    generateRecurring(db, NOV_30);
    expect(generateRecurring(db, DEC_2)).toBe(6);
    expect(generateRecurring(db, DEC_2)).toBe(0);
    expect(generated('2026-12')).toHaveLength(6);
  });

  it('never duplicates even if last_generated_month is lost (unique index)', () => {
    generateRecurring(db, NOV_30);
    db.delete(expenses).where(eq(expenses.status, 'needs_amount')).run(); // pretend 2 are gone
    setSetting(db, 'last_generated_month', '2026-10'); // force the same period to run again
    expect(generateRecurring(db, NOV_30)).toBe(2); // only the two missing ones come back
    expect(generated('2026-11')).toHaveLength(6);
  });

  it('back-fills at most 12 months after a long break', () => {
    generateRecurring(db, new Date(2024, 0, 15));
    generateRecurring(db, NOV_30);
    const months = new Set(
      db
        .select()
        .from(expenses)
        .all()
        .map((e) => e.recurringMonth),
    );
    expect(months.size).toBe(13); // Jan 2024 + the 12 most recent
    expect(months.has('2025-12')).toBe(true);
    expect(months.has('2025-11')).toBe(false);
  });

  it('skips paused items and dates entries on the month start day', () => {
    setMonthStartDay(db, 25);
    generateRecurring(db, NOV_30); // period 2026-11 runs from 25 Nov
    expect(generated('2026-11')[0]?.spentAt).toBe('2026-11-25T00:00:00');
    expect(generated('2026-11').some((e) => e.note === 'Gym')).toBe(false);
  });

  it('confirms a varies entry once its amount is filled in', () => {
    generateRecurring(db, NOV_30);
    const tax = generated('2026-11').find((e) => e.note === 'Tax')!;
    updateExpense(db, tax.id, { amountMinor: RSD(4200) }, NOV_30);
    expect(periodTotal(db, NOV)).toBe(RSD(18200));
    expect(generatedSummary(db, '2026-11').needsAmount).toHaveLength(1);
  });
});

describe('template', () => {
  it('adds an item that starts next month, or also this month when asked', () => {
    generateRecurring(db, NOV_30);
    const netflix = addRecurring(
      db,
      { name: ' Netflix ', defaultAmountMinor: RSD(1200), categoryId: cat['Utilities']! },
      {},
      NOV_30,
    );
    expect(netflix.name).toBe('Netflix');
    expect(generated('2026-11').some((e) => e.note === 'Netflix')).toBe(false);
    generateRecurring(db, DEC_2);
    expect(generated('2026-12').some((e) => e.note === 'Netflix')).toBe(true);

    addRecurring(
      db,
      { name: 'Spotify', defaultAmountMinor: RSD(700), categoryId: cat['Utilities']! },
      { alsoCurrentPeriod: true },
      DEC_2,
    );
    expect(generated('2026-12').find((e) => e.note === 'Spotify')?.amountMinor).toBe(RSD(700));
  });

  it('edits the template without touching existing entries', () => {
    generateRecurring(db, NOV_30);
    const fuel = recurringOverview(db)
      .categories.flatMap((c) => c.items)
      .find((i) => i.name === 'Fuel')!;
    updateRecurring(db, fuel.id, { defaultAmountMinor: RSD(7000) }, NOV_30);
    expect(generated('2026-11').find((e) => e.note === 'Fuel')?.amountMinor).toBe(RSD(6000));
    generateRecurring(db, DEC_2);
    expect(generated('2026-12').find((e) => e.note === 'Fuel')?.amountMinor).toBe(RSD(7000));
  });

  it('pauses an item', () => {
    const fuel = recurringOverview(db)
      .categories.flatMap((c) => c.items)
      .find((i) => i.name === 'Fuel')!;
    updateRecurring(db, fuel.id, { active: false });
    generateRecurring(db, NOV_30);
    expect(generated('2026-11').some((e) => e.note === 'Fuel')).toBe(false);
  });

  it('deletes an item but keeps its entries, and undo re-links them', () => {
    generateRecurring(db, NOV_30);
    const fuel = generated('2026-11').find((e) => e.note === 'Fuel')!;
    const deleted = deleteRecurring(db, fuel.recurringId!);
    expect(getRecurring(db, fuel.recurringId!)).toBeUndefined();
    expect(listExpenses(db, NOV).find((e) => e.id === fuel.id)?.recurringId).toBeNull();
    expect(periodTotal(db, NOV)).toBe(RSD(14000)); // history unchanged

    restoreRecurring(db, deleted);
    expect(getRecurring(db, fuel.recurringId!)?.name).toBe('Fuel');
    expect(listExpenses(db, NOV).find((e) => e.id === fuel.id)?.recurringId).toBe(fuel.recurringId);
  });

  it('rejects an empty name or a negative amount', () => {
    expect(() =>
      addRecurring(db, { name: '  ', defaultAmountMinor: 100, categoryId: cat['Tax']! }),
    ).toThrow();
    expect(() =>
      addRecurring(db, { name: 'X', defaultAmountMinor: -1, categoryId: cat['Tax']! }),
    ).toThrow();
  });
});

describe('recurringOverview', () => {
  it('groups the seeded template by category with subtotals (matches 08-recurring-expenses.png)', () => {
    const overview = recurringOverview(db);
    expect(overview.monthlyTotalMinor).toBe(RSD(14000));
    expect(overview.activeCount).toBe(6);
    expect(overview.pausedCount).toBe(1);
    expect(overview.groups.map((g) => g.name)).toEqual(['Recurring Expenses']);
    expect(
      overview.categories.map((c) => [c.name, c.subtotalMinor, c.items.map((i) => i.name)]),
    ).toEqual([
      ['Utilities', RSD(6000), ['Electricity', 'Phone, internet & TV']],
      ['Transport', RSD(6000), ['Fuel', 'Car maintenance']],
      ['Tax', 0, ['Tax']],
      ['Bank fees', RSD(2000), ['Bank fees']],
      ['Fitness', 0, ['Gym']],
    ]);
  });
});
