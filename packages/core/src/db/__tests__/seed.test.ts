import { eq, isNull, sum } from 'drizzle-orm';

import { getCurrency, getMonthStartDay, listCategories } from '../repository';
import { categories, recurringExpenses } from '../schema';
import { seedIfEmpty } from '../seed';
import { seedWithSamples } from '../test-seed';
import { createTestDb } from '../test-db';
import type { Db } from '../types';

let db: Db;

beforeEach(async () => {
  db = await createTestDb();
});

it('seeds groups, subcategories and settings once, and no recurring expenses', () => {
  expect(seedIfEmpty(db)).toBe(true);

  const groups = db.select().from(categories).where(isNull(categories.parentId)).all();
  expect(groups.map((g) => [g.name, g.color])).toEqual([
    ['Recurring Expenses', '#7C5CD6'],
    ['Going Out', '#F08C3A'],
    ['Food', '#2F9E5B'],
    ['Home', '#3E7BD9'],
    ['Stuff/Gifts', '#E05297'],
    ['Trips', '#14A3B8'],
    ['Other', '#A3ACA8'],
  ]);

  const recurringGroup = groups[0]!;
  const subs = db.select().from(categories).where(eq(categories.parentId, recurringGroup.id)).all();
  expect(subs.map((s) => s.name)).toEqual([
    'Utilities',
    'Transport',
    'Tax',
    'Bank fees',
    'Fitness',
  ]);
  expect(subs.every((s) => s.color === null)).toBe(true);

  expect(db.select().from(recurringExpenses).all()).toEqual([]);

  expect(getCurrency(db)).toBe('RSD');
  expect(getMonthStartDay(db)).toBe(1);

  expect(seedIfEmpty(db)).toBe(false);
  expect(listCategories(db)).toHaveLength(12);
});

it('adds the sample recurring template for tests', () => {
  expect(seedWithSamples(db)).toBe(true);
  expect(db.select().from(recurringExpenses).all()).toHaveLength(7);
  const monthly = db
    .select({ total: sum(recurringExpenses.defaultAmountMinor) })
    .from(recurringExpenses)
    .where(eq(recurringExpenses.active, true))
    .get();
  expect(Number(monthly?.total)).toBe(1_400_000); // 14.000 RSD
});
