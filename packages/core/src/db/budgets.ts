// Monthly budget. A budget set for a month applies to it and every later month until another
// month sets a different one (so it's entered once, not every month). NULL = no budget from then on.
import { asc, desc, eq, lte } from 'drizzle-orm';

import { type PeriodKey, shiftPeriod, toLocalIso } from '../lib/dates';

import { notifyDataChanged } from './changes';
import { type Budget, budgets } from './schema';
import type { Db } from './types';

/** The budget in force in `month` (minor units), or null when there is none. */
export function getBudget(db: Db, month: PeriodKey): number | null {
  const row = db
    .select()
    .from(budgets)
    .where(lte(budgets.month, month))
    .orderBy(desc(budgets.month))
    .limit(1)
    .get();
  return row?.amountMinor ?? null;
}

/** Sets (or with null, removes) the budget from `month` on. Later months' own budgets stay. */
export function setBudget(
  db: Db,
  month: PeriodKey,
  amountMinor: number | null,
  now = new Date(),
): void {
  if (amountMinor !== null && (!Number.isInteger(amountMinor) || amountMinor <= 0)) {
    throw new Error('A budget must be a positive amount');
  }
  db.transaction((tx) => {
    if (getBudget(tx, shiftPeriod(month, -1)) === amountMinor) {
      // Same as what the month before already carries forward: no row needed.
      tx.delete(budgets).where(eq(budgets.month, month)).run();
    } else {
      tx.insert(budgets)
        .values({ month, amountMinor, updatedAt: toLocalIso(now) })
        .onConflictDoUpdate({
          target: budgets.month,
          set: { amountMinor, updatedAt: toLocalIso(now) },
        })
        .run();
    }
  });
  notifyDataChanged();
}

export function listBudgets(db: Db): Budget[] {
  return db.select().from(budgets).orderBy(asc(budgets.month)).all();
}
