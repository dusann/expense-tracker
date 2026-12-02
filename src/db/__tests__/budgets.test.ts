import { getBudget, listBudgets, setBudget } from '../budgets';
import { createTestDb } from '../test-db';

const NOW = new Date(2026, 11, 2, 12, 0);

it('has no budget until one is set', async () => {
  const db = await createTestDb();
  expect(getBudget(db, '2026-12')).toBeNull();
});

it('carries a budget forward to later months, not earlier ones', async () => {
  const db = await createTestDb();
  setBudget(db, '2026-10', 15_000_000, NOW);
  expect(getBudget(db, '2026-09')).toBeNull();
  expect(getBudget(db, '2026-10')).toBe(15_000_000);
  expect(getBudget(db, '2027-03')).toBe(15_000_000);
});

it('a later month can change or remove it without touching earlier months', async () => {
  const db = await createTestDb();
  setBudget(db, '2026-10', 15_000_000, NOW);
  setBudget(db, '2026-12', 20_000_000, NOW);
  setBudget(db, '2027-02', null, NOW);
  expect(getBudget(db, '2026-11')).toBe(15_000_000);
  expect(getBudget(db, '2027-01')).toBe(20_000_000);
  expect(getBudget(db, '2027-02')).toBeNull();
  // An earlier change keeps later months' own budgets.
  setBudget(db, '2026-10', 10_000_000, NOW);
  expect(getBudget(db, '2026-11')).toBe(10_000_000);
  expect(getBudget(db, '2026-12')).toBe(20_000_000);
});

it('keeps no row when the month just repeats the one before', async () => {
  const db = await createTestDb();
  setBudget(db, '2026-10', 15_000_000, NOW);
  setBudget(db, '2026-12', 20_000_000, NOW);
  setBudget(db, '2026-12', 15_000_000, NOW);
  setBudget(db, '2026-08', null, NOW);
  expect(listBudgets(db).map((b) => [b.month, b.amountMinor])).toEqual([['2026-10', 15_000_000]]);
});

it('rejects zero, negative and fractional budgets', async () => {
  const db = await createTestDb();
  for (const bad of [0, -100, 1.5]) expect(() => setBudget(db, '2026-12', bad, NOW)).toThrow();
});
