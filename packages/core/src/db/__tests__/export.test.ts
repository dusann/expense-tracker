import { buildWorkbook } from '../../export/workbook';

import { loadExport } from '../export';
import { generateRecurring } from '../recurring';
import { addExpense, deleteExpense, listCategories, periodTotal } from '../repository';
import { seedWithSamples } from '../test-seed';
import { createTestDb } from '../test-db';
import type { Db } from '../types';
import { periodRange } from '../../lib/dates';

const NOW = new Date(2026, 10, 30, 18, 0);
let db: Db;

beforeEach(async () => {
  db = await createTestDb();
  seedWithSamples(db, NOW);
  generateRecurring(db, NOW);
  const cat = Object.fromEntries(listCategories(db).map((c) => [c.name, c.id]));
  addExpense(
    db,
    {
      amountMinor: 234000,
      categoryId: cat['Food'],
      spentAt: '2026-11-30T14:32:00',
      note: 'Maxi',
    },
    NOW,
  );
  addExpense(db, { amountMinor: 38000, spentAt: '2026-11-29T18:40:00' }, NOW);
  addExpense(
    db,
    { amountMinor: 100000, categoryId: cat['Trips'], spentAt: '2026-10-15T10:00:00' },
    NOW,
  );
  const gone = addExpense(db, { amountMinor: 999900, spentAt: '2026-11-20T10:00:00' }, NOW);
  deleteExpense(db, gone.id, NOW);
});

it('loads confirmed, not-deleted expenses for the month, oldest first', () => {
  const { input, fileName } = loadExport(db, { kind: 'month' }, NOW);
  expect(fileName).toBe('expenses_2026-11.xlsx');
  expect(input.entries.map((e) => [e.group, e.category, e.note])).toEqual([
    ['Recurring Expenses', 'Utilities', 'Electricity'],
    ['Recurring Expenses', 'Utilities', 'Phone, internet & TV'],
    ['Recurring Expenses', 'Transport', 'Fuel'],
    ['Recurring Expenses', 'Bank fees', 'Bank fees'],
    ['Uncategorized', '', ''],
    ['Food', '', 'Maxi'],
  ]);
  // The workbook Sum equals the app's total for the month.
  const total = input.entries.reduce((sum, e) => sum + e.amountMinor, 0);
  expect(total).toBe(periodTotal(db, periodRange('2026-11', 1)));
});

it('plans the recurring template per month in the export', () => {
  const month = loadExport(db, { kind: 'month' }, NOW).input;
  expect(month.groups).toEqual([
    {
      name: 'Recurring Expenses',
      plannedMinor: 1_400_000,
      plannedBySubcategory: { Utilities: 600_000, Transport: 600_000, 'Bank fees': 200_000 },
    },
  ]);
  const range = loadExport(db, { kind: 'range', from: '2026-10-01', to: '2026-11-30' }, NOW).input;
  expect(range.groups[0]?.plannedMinor).toBe(2_800_000);
});

it('exports in the given language', () => {
  const { input, label, fileName } = loadExport(db, { kind: 'all' }, NOW, 'sr');
  expect(fileName).toBe('expenses_2026-10-15_2026-11-30.xlsx');
  expect(label).toMatch(/^Sve vreme · 15\. okt/);
  expect(input.language).toBe('sr');
  expect(input.entries.map((e) => e.group)).toContain('Bez kategorije');
  expect(buildWorkbook(input).sheets.map((s) => s.name)).toEqual([
    'Rezime',
    'Po mesecima',
    'Unosi',
  ]);
});

it('exports all time from the first expense', () => {
  const { input, fileName } = loadExport(db, { kind: 'all' }, NOW);
  expect(fileName).toBe('expenses_2026-10-15_2026-11-30.xlsx');
  expect(input.months).toEqual(['2026-10', '2026-11']);
  expect(input.entries[0]?.group).toBe('Trips');
  expect(() => buildWorkbook(input)).not.toThrow();
});
