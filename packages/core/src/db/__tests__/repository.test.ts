import { eq } from 'drizzle-orm';

import { ALL_TIME, periodRange } from '../../lib/dates';
import { newId } from '../../lib/id';

import { getDataVersion } from '../changes';
import {
  addExpense,
  dailyTotals,
  deleteExpense,
  getExpense,
  getSetting,
  groupTotals,
  listCategories,
  listChipGroups,
  listExpenses,
  periodTotal,
  purgeDeleted,
  restoreExpense,
  restoreExpenseSnapshot,
  setMonthStartDay,
  updateExpense,
} from '../repository';
import { expenses, recurringExpenses } from '../schema';
import { seedIfEmpty } from '../seed';
import { createTestDb } from '../test-db';
import type { Db } from '../types';

const RSD = (whole: number) => whole * 100;
const NOV = periodRange('2026-11', 1);
const NOW = new Date(2026, 10, 30, 18, 0, 0);

let db: Db;
let cat: Record<string, string>;

/** A `needs_amount` entry like recurring generation creates (M5). */
function insertNeedsAmount(categoryId: string, spentAt: string, amountMinor = 0) {
  const id = newId();
  db.insert(expenses)
    .values({
      id,
      amountMinor,
      categoryId,
      spentAt,
      status: 'needs_amount',
      createdAt: spentAt,
      updatedAt: spentAt,
    })
    .run();
  return id;
}

beforeEach(async () => {
  db = await createTestDb();
  seedIfEmpty(db, NOW);
  cat = Object.fromEntries(listCategories(db).map((c) => [c.name, c.id]));
});

describe('a seeded November', () => {
  let deletedId: string;
  let needsAmountId: string;

  beforeEach(() => {
    const add = (whole: number, name: string | null, spentAt: string, note?: string) =>
      addExpense(
        db,
        { amountMinor: RSD(whole), categoryId: name ? cat[name] : null, spentAt, note },
        NOW,
      );

    add(100, 'Other', '2026-11-01T00:00:00'); // first second of the period
    add(3000, 'Utilities', '2026-11-01T00:00:00', 'Electricity'); // subcategory of Recurring
    add(6800, 'Stuff/Gifts', '2026-11-29T19:00:00', 'Birthday gift');
    add(450, 'Going Out', '2026-11-30T08:05:00', 'Taxi');
    add(1150, 'Going Out', '2026-11-30T12:10:00', 'Lunch');
    add(2340, 'Food/Home', '2026-11-30T14:32:00', 'Maxi');
    add(500, null, '2026-11-15T10:00:00'); // Uncategorized
    add(1000, 'Food/Home', '2026-10-31T23:59:59'); // October
    add(777, 'Food/Home', '2026-12-01T00:00:00'); // December
    deletedId = add(9999, 'Trips', '2026-11-20T10:00:00').id;
    deleteExpense(db, deletedId, NOW);
    needsAmountId = insertNeedsAmount(cat['Transport']!, '2026-11-01T00:00:00');
  });

  it('totals only confirmed, not-deleted expenses inside the period', () => {
    // 100 + 3000 + 6800 + 450 + 1150 + 2340 + 500
    expect(periodTotal(db, NOV)).toBe(RSD(14_340));
    expect(periodTotal(db, periodRange('2026-10', 1))).toBe(RSD(1000));
    expect(periodTotal(db, periodRange('2026-09', 1))).toBe(0);
  });

  it('ignores needs_amount entries even if they carry an amount', () => {
    insertNeedsAmount(cat['Tax']!, '2026-11-02T00:00:00', RSD(50_000));
    expect(periodTotal(db, NOV)).toBe(RSD(14_340));
    expect(groupTotals(db, NOV)[1]).toMatchObject({ name: 'Recurring Expenses', count: 1 });
    expect(dailyTotals(db, NOV).find((d) => d.day === '2026-11-02')).toBeUndefined();
  });

  it('rolls subcategories into their group, sorted by amount', () => {
    expect(groupTotals(db, NOV).map((g) => [g.name, g.totalMinor, g.count])).toEqual([
      ['Stuff/Gifts', RSD(6800), 1],
      ['Recurring Expenses', RSD(3000), 1],
      ['Food/Home', RSD(2340), 1],
      ['Going Out', RSD(1600), 2],
      [null, RSD(500), 1], // Uncategorized
      ['Other', RSD(100), 1],
    ]);
    const sumOfGroups = groupTotals(db, NOV).reduce((s, g) => s + g.totalMinor, 0);
    expect(sumOfGroups).toBe(periodTotal(db, NOV));
  });

  it('filters totals by group, including subcategories', () => {
    expect(periodTotal(db, NOV, cat['Recurring Expenses'])).toBe(RSD(3000));
    expect(periodTotal(db, NOV, cat['Going Out'])).toBe(RSD(1600));
    expect(periodTotal(db, NOV, null)).toBe(RSD(500));
  });

  it('sums per day', () => {
    expect(dailyTotals(db, NOV)).toEqual([
      { day: '2026-11-01', totalMinor: RSD(3100) },
      { day: '2026-11-15', totalMinor: RSD(500) },
      { day: '2026-11-29', totalMinor: RSD(6800) },
      { day: '2026-11-30', totalMinor: RSD(3940) },
    ]);
  });

  it('can leave generated recurring entries out of the daily sums', () => {
    const template = db.select().from(recurringExpenses).get()!;
    db.update(expenses)
      .set({ recurringId: template.id, recurringMonth: '2026-11' })
      .where(eq(expenses.amountMinor, RSD(3000)))
      .run();
    expect(dailyTotals(db, NOV, { withoutRecurring: true })[0]).toEqual({
      day: '2026-11-01',
      totalMinor: RSD(100),
    });
    expect(dailyTotals(db, NOV)[0]).toEqual({ day: '2026-11-01', totalMinor: RSD(3100) });
  });

  it('lists the period newest first with group info, hiding deleted rows', () => {
    const rows = listExpenses(db, NOV);
    expect(rows).toHaveLength(8); // 7 confirmed + 1 needs_amount
    expect(rows.map((r) => r.note).slice(0, 3)).toEqual(['Maxi', 'Lunch', 'Taxi']);
    expect(rows.find((r) => r.id === deletedId)).toBeUndefined();

    const electricity = rows.find((r) => r.note === 'Electricity')!;
    expect(electricity).toMatchObject({
      categoryName: 'Utilities',
      groupName: 'Recurring Expenses',
      color: '#7C5CD6',
    });
    const uncategorized = rows.find((r) => r.categoryId === null)!;
    expect(uncategorized).toMatchObject({ groupId: null, groupName: null, color: null });

    expect(listExpenses(db, NOV, { limit: 4 }).map((r) => r.note)).toEqual([
      'Maxi',
      'Lunch',
      'Taxi',
      'Birthday gift',
    ]);
    expect(listExpenses(db, NOV, { groupId: cat['Recurring Expenses'] })).toHaveLength(2);
  });

  it('restores a deleted expense and its totals on undo', () => {
    restoreExpense(db, deletedId);
    expect(periodTotal(db, NOV)).toBe(RSD(14_340 + 9999));
    expect(listExpenses(db, NOV).some((r) => r.id === deletedId)).toBe(true);
  });

  it('confirms a needs_amount entry when its amount is filled in', () => {
    const updated = updateExpense(db, needsAmountId, { amountMinor: RSD(4200) }, NOW);
    expect(updated.status).toBe('confirmed');
    expect(periodTotal(db, NOV)).toBe(RSD(14_340 + 4200));
  });

  it('lists all time in pages, with group-filtered day totals', () => {
    const all = listExpenses(db, ALL_TIME);
    expect(all.map((r) => r.spentAt.slice(0, 10))).toEqual(
      [...all.map((r) => r.spentAt.slice(0, 10))].sort().reverse(),
    );
    expect(all).toHaveLength(10); // 9 confirmed across Oct–Dec + 1 needs_amount; deleted hidden
    expect(listExpenses(db, ALL_TIME, { limit: 3 }).map((r) => r.id)).toEqual(
      all.slice(0, 3).map((r) => r.id),
    );
    expect(dailyTotals(db, ALL_TIME, { groupId: cat['Food/Home'] })).toEqual([
      { day: '2026-10-31', totalMinor: RSD(1000) },
      { day: '2026-11-30', totalMinor: RSD(2340) },
      { day: '2026-12-01', totalMinor: RSD(777) },
    ]);
  });

  it('respects month_start_day through the period range', () => {
    setMonthStartDay(db, 15);
    // 15 Nov – 15 Dec: 500 + 6800 + 450 + 1150 + 2340 + 777
    expect(periodTotal(db, periodRange('2026-11', 15))).toBe(RSD(12_017));
  });
});

describe('addExpense', () => {
  it('requires a positive integer amount', () => {
    for (const amount of [0, -100, 12.5]) {
      expect(() => addExpense(db, { amountMinor: amount })).toThrow();
    }
  });

  it('defaults date to now, trims the note and remembers the category', () => {
    const row = addExpense(
      db,
      { amountMinor: RSD(1250), categoryId: cat['Trips'], note: '  Ferry ' },
      NOW,
    );
    expect(row).toMatchObject({
      spentAt: '2026-11-30T18:00:00',
      note: 'Ferry',
      currency: 'RSD',
      status: 'confirmed',
    });
    expect(getSetting(db, 'last_category_id')).toBe(cat['Trips']);
  });

  it('rejects an unknown category', () => {
    expect(() => addExpense(db, { amountMinor: 100, categoryId: 'nope' })).toThrow();
  });
});

describe('updateExpense', () => {
  it('changes only the given fields', () => {
    const row = addExpense(db, { amountMinor: 100, note: 'Coffee' }, NOW);
    const updated = updateExpense(db, row.id, { categoryId: cat['Going Out'] }, NOW);
    expect(updated).toMatchObject({
      amountMinor: 100,
      note: 'Coffee',
      categoryId: cat['Going Out'],
    });
  });

  it('refuses deleted or missing expenses', () => {
    const row = addExpense(db, { amountMinor: 100 }, NOW);
    deleteExpense(db, row.id, NOW);
    expect(() => updateExpense(db, row.id, { note: 'x' })).toThrow();
    expect(() => updateExpense(db, 'missing', { note: 'x' })).toThrow();
  });
});

describe('purgeDeleted', () => {
  it('removes only rows deleted more than 30 days ago', () => {
    const old = addExpense(db, { amountMinor: 100 }, NOW);
    const recent = addExpense(db, { amountMinor: 200 }, NOW);
    const kept = addExpense(db, { amountMinor: 300 }, NOW);
    deleteExpense(db, old.id, new Date(2026, 9, 30, 17, 0, 0)); // 31 days before NOW
    deleteExpense(db, recent.id, new Date(2026, 10, 1, 19, 0, 0)); // 29 days before NOW

    expect(purgeDeleted(db, NOW)).toBe(1);
    const ids = db
      .select({ id: expenses.id })
      .from(expenses)
      .all()
      .map((r) => r.id);
    expect(ids.sort()).toEqual([recent.id, kept.id].sort());
    expect(db.select().from(expenses).where(eq(expenses.id, old.id)).get()).toBeUndefined();
  });
});

describe('listChipGroups', () => {
  it('lists active groups in order, last-used group first', () => {
    const names = () => listChipGroups(db).map((g) => g.name);
    expect(names()).toEqual([
      'Recurring Expenses',
      'Going Out',
      'Food/Home',
      'Stuff/Gifts',
      'Trips',
      'Other',
    ]);

    addExpense(db, { amountMinor: 100, categoryId: cat['Trips'] }, NOW);
    expect(names()[0]).toBe('Trips');

    addExpense(db, { amountMinor: 100, categoryId: cat['Transport'] }, NOW);
    expect(names().slice(0, 2)).toEqual(['Recurring Expenses', 'Going Out']);
  });
});

describe('edit undo', () => {
  it('restores a needs_amount entry exactly, including its status', () => {
    const id = insertNeedsAmount(cat['Tax']!, '2026-11-01T00:00:00');
    const before = getExpense(db, id)!;
    updateExpense(db, id, { amountMinor: RSD(5000), note: 'Property tax' }, NOW);
    restoreExpenseSnapshot(db, before);
    expect(getExpense(db, id)).toEqual(before);
  });
});

describe('change notifications', () => {
  it('bumps the data version on every write', () => {
    const start = getDataVersion();
    const row = addExpense(db, { amountMinor: 100 }, NOW);
    updateExpense(db, row.id, { note: 'x' }, NOW);
    deleteExpense(db, row.id, NOW);
    restoreExpense(db, row.id);
    expect(getDataVersion()).toBeGreaterThanOrEqual(start + 4);
  });
});
