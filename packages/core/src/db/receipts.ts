// F12: expenses added by scanning a fiscal receipt's QR. The receipt reference catches a second scan
// of the same receipt; the category chosen for a shop is remembered and pre-selected next time.
import { and, eq, isNull } from 'drizzle-orm';

import { toLocalIso } from '../lib/dates';

import { notifyDataChanged } from './changes';
import { getCategory } from './categories';
import { type Expense, expenses, receiptShops } from './schema';
import type { Db } from './types';

/** The (not deleted) expense already added from this receipt, if any. */
export function findReceiptExpense(db: Db, receiptRef: string): Expense | null {
  return (
    db
      .select()
      .from(expenses)
      .where(and(eq(expenses.receiptRef, receiptRef), isNull(expenses.deletedAt)))
      .limit(1)
      .get() ?? null
  );
}

/**
 * The category id last chosen for this shop, or null when none was (or it was Uncategorized),
 * or the category (or its group) has since been archived or no longer exists.
 */
export function shopCategory(db: Db, shopId: string): string | null {
  const row = db.select().from(receiptShops).where(eq(receiptShops.shopId, shopId)).get();
  if (!row?.categoryId) return null;
  const category = getCategory(db, row.categoryId);
  if (!category || category.archived) return null;
  if (category.parentId !== null && getCategory(db, category.parentId)?.archived) return null;
  return category.id;
}

/** Remembers the category (null = Uncategorized) chosen for a shop's receipts. */
export function rememberShopCategory(
  db: Db,
  shopId: string,
  categoryId: string | null,
  now = new Date(),
): void {
  const updatedAt = toLocalIso(now);
  db.insert(receiptShops)
    .values({ shopId, categoryId, updatedAt })
    .onConflictDoUpdate({ target: receiptShops.shopId, set: { categoryId, updatedAt } })
    .run();
  notifyDataChanged();
}
