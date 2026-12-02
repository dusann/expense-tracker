import {
  backupErrorText,
  backupIsDue,
  createBackup,
  InvalidBackupError,
  parseBackup,
  restoreBackup,
} from '../backup';
import { getBudget, setBudget } from '../budgets';
import { addGroup, categoryTree } from '../categories';
import { findReceiptExpense, shopCategory } from '../receipts';
import { generatedSummary, generateRecurring, recurringOverview } from '../recurring';
import {
  addExpense,
  deleteExpense,
  getSetting,
  groupTotals,
  listCategories,
  listExpenses,
  periodTotal,
  setMonthStartDay,
  setSetting,
} from '../repository';
import { seedWithSamples } from '../test-seed';
import { createTestDb } from '../test-db';
import { listTrips, startTrip } from '../trips';
import type { Db } from '../types';
import { ALL_TIME, periodRange } from '../../lib/dates';

const NOW = new Date(2026, 10, 30, 18, 0);

async function usedDatabase(): Promise<Db> {
  const db = await createTestDb();
  seedWithSamples(db, NOW);
  generateRecurring(db, new Date(2026, 9, 5));
  generateRecurring(db, NOW);
  const pets = addGroup(db, 'Pets');
  const cat = Object.fromEntries(listCategories(db).map((c) => [c.name, c.id]));
  addExpense(
    db,
    {
      amountMinor: 234050,
      categoryId: cat['Food'],
      spentAt: '2026-11-30T14:32:00',
      note: 'Maxi',
    },
    NOW,
  );
  addExpense(db, { amountMinor: 120000, categoryId: pets.id, spentAt: '2026-10-12T09:00:00' }, NOW);
  addExpense(db, { amountMinor: 38000, spentAt: '2026-11-29T18:40:00' }, NOW);
  addExpense(
    db,
    {
      amountMinor: 125050,
      categoryId: pets.id,
      spentAt: '2026-11-27T11:15:00',
      receiptRef: 'REQ12345-SIG67890-77',
      shopId: 'SHOP1',
    },
    NOW,
  );
  deleteExpense(
    db,
    addExpense(db, { amountMinor: 999, spentAt: '2026-11-20T10:00:00' }, NOW).id,
    NOW,
  );
  const trip = startTrip(db, 'Greece 2026', new Date(2026, 10, 28));
  addExpense(db, { amountMinor: 45000, spentAt: '2026-11-28T20:00:00', tripId: trip.id }, NOW);
  setBudget(db, '2026-10', 15_000_000, NOW);
  setBudget(db, '2026-12', null, NOW);
  setSetting(db, 'currency', 'EUR');
  setMonthStartDay(db, 1);
  return db;
}

const snapshot = (db: Db) => ({
  nov: periodTotal(db, periodRange('2026-11', 1)),
  oct: periodTotal(db, periodRange('2026-10', 1)),
  groups: groupTotals(db, periodRange('2026-11', 1)),
  all: listExpenses(db, ALL_TIME).map((e) => [e.id, e.amountMinor, e.status, e.categoryName]),
  tree: categoryTree(db).map((g) => [g.name, g.color, g.subcategories.map((s) => s.name)]),
  recurring: recurringOverview(db).monthlyTotalMinor,
  needsAmount: generatedSummary(db, '2026-11').needsAmount.length,
  currency: getSetting(db, 'currency'),
  trips: listTrips(db).map((t) => [t.name, t.totalMinor, t.count, t.endedAt]),
  lastGenerated: getSetting(db, 'last_generated_month'),
  budgets: ['2026-09', '2026-11', '2026-12'].map((m) => getBudget(db, m)),
  receipt: findReceiptExpense(db, 'REQ12345-SIG67890-77')?.amountMinor ?? null,
  shop: shopCategory(db, 'SHOP1'),
});

it('round-trips: a backup restored on a fresh install reproduces all totals', async () => {
  const source = await usedDatabase();
  const json = JSON.stringify(createBackup(source, NOW));

  const fresh = await createTestDb();
  seedWithSamples(fresh); // a fresh install has the default data
  restoreBackup(fresh, parseBackup(json));

  expect(snapshot(fresh)).toEqual(snapshot(source));
  expect(getSetting(fresh, 'last_backup_at')).toBe('2026-11-30T18:00:00');
  // Deleted expenses aren't in the backup.
  expect(createBackup(source, NOW).expenses.some((e) => e.amountMinor === 999)).toBe(false);
});

it('rejects files that are not valid backups, leaving data untouched', async () => {
  const db = await usedDatabase();
  const before = snapshot(db);
  const good = createBackup(db, NOW);
  const bad = [
    'not json',
    JSON.stringify({ hello: 'world' }),
    JSON.stringify({ ...good, format: 99 }),
    JSON.stringify({ ...good, expenses: [{ ...good.expenses[0], amountMinor: -5 }] }),
    JSON.stringify({ ...good, expenses: [{ ...good.expenses[0], categoryId: 'missing' }] }),
    JSON.stringify({ ...good, categories: good.categories.filter((c) => c.parentId !== null) }),
    JSON.stringify({ ...good, budgets: [{ ...good.budgets[0], amountMinor: 0 }] }),
    JSON.stringify({ ...good, budgets: undefined }),
    JSON.stringify({ ...good, receiptShops: undefined }),
    JSON.stringify({ ...good, receiptShops: [{ ...good.receiptShops[0], categoryId: 'missing' }] }),
    JSON.stringify({ ...good, expenses: [{ ...good.expenses[0], receiptRef: 5 }] }),
  ];
  for (const text of bad) expect(() => parseBackup(text)).toThrow(InvalidBackupError);
  expect(snapshot(db)).toEqual(before);
});

it('says why a file is not a valid backup, in English and Serbian', () => {
  const reason = (text: string) => {
    try {
      parseBackup(text);
    } catch (error) {
      if (error instanceof InvalidBackupError) return error;
    }
    throw new Error('expected an InvalidBackupError');
  };
  const notJson = reason('not json');
  expect(notJson.code).toBe('notJson');
  expect(notJson.message).toBe('Not a backup file (not JSON)');
  expect(backupErrorText(notJson, 'sr')).toBe('Ovo nije fajl rezervne kopije (nije JSON)');

  const format = reason(JSON.stringify({ app: 'expense-tracker', format: 99 }));
  expect(format.reason).toEqual({ code: 'unsupportedFormat', format: '99' });
  expect(format.message).toBe("Backup format 99 isn't supported");
  expect(backupErrorText(format, 'sr')).toBe('Format rezervne kopije 99 nije podržan');

  const row = reason(
    JSON.stringify({
      app: 'expense-tracker',
      format: 3,
      createdAt: '2026-11-30T18:00:00',
      settings: {},
      categories: [{ id: 1 }],
    }),
  );
  expect(row.reason).toEqual({ code: 'damagedRow', part: 'categories', row: 1 });
  expect(row.message).toBe('Damaged categories row 1');
  expect(backupErrorText(row, 'en')).toBe(row.message);
  expect(backupErrorText(row, 'sr')).toBe('Oštećen red 1 (kategorije)');
});

it('still restores a format 1 backup (before trips)', async () => {
  const source = await usedDatabase();
  const v2 = createBackup(source, NOW);
  const v1 = {
    ...v2,
    format: 1,
    trips: undefined,
    budgets: undefined,
    receiptShops: undefined,
    expenses: v2.expenses.map((e) => ({ ...e, tripId: undefined, receiptRef: undefined })),
  };
  const fresh = await createTestDb();
  restoreBackup(fresh, parseBackup(JSON.stringify(v1)));
  expect(listTrips(fresh)).toEqual([]);
  expect(periodTotal(fresh, periodRange('2026-11', 1))).toBe(
    periodTotal(source, periodRange('2026-11', 1)),
  );
});

it('still restores a format 2 backup (before budgets)', async () => {
  const source = await usedDatabase();
  const v2 = {
    ...createBackup(source, NOW),
    format: 2,
    budgets: undefined,
    receiptShops: undefined,
  };
  const fresh = await createTestDb();
  restoreBackup(fresh, parseBackup(JSON.stringify(v2)));
  expect(getBudget(fresh, '2026-11')).toBeNull();
  expect(listTrips(fresh)).toHaveLength(1);
});

it('still restores a format 3 backup (before scanned receipts)', async () => {
  const source = await usedDatabase();
  const v4 = createBackup(source, NOW);
  const v3 = {
    ...v4,
    format: 3,
    receiptShops: undefined,
    expenses: v4.expenses.map((e) => ({ ...e, receiptRef: undefined })),
  };
  const fresh = await createTestDb();
  restoreBackup(fresh, parseBackup(JSON.stringify(v3)));
  expect(shopCategory(fresh, 'SHOP1')).toBeNull();
  expect(findReceiptExpense(fresh, 'REQ12345-SIG67890-77')).toBeNull();
  expect(getBudget(fresh, '2026-11')).toBe(15_000_000);
  expect(periodTotal(fresh, periodRange('2026-11', 1))).toBe(
    periodTotal(source, periodRange('2026-11', 1)),
  );
});

describe('backupIsDue', () => {
  const now = new Date(2026, 10, 30, 12);
  it.each([
    [null, null, false], // nothing to back up yet
    [null, '2026-11-20', false], // using it for 10 days
    [null, '2026-10-20', true], // over 30 days, never backed up
    ['2026-11-15T10:00:00', '2026-01-01', false],
    ['2026-10-29T10:00:00', '2026-01-01', true],
  ])('last %p, first %p → %p', (last, first, due) => {
    expect(backupIsDue(last, first, now)).toBe(due);
  });
});
