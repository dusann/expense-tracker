// F12: expenses added by scanning a fiscal receipt's QR. The receipt reference catches a second scan
// of the same receipt. A scan's category is the one last chosen for its shop, else the default
// receipt category from Settings (Other unless the user picked another).
import { and, eq, isNull } from 'drizzle-orm';

import { toLocalIso } from '../lib/dates';
import type { FiscalReceipt } from '../receipts/fiscalQr';

import { notifyDataChanged } from './changes';
import { getCategory } from './categories';
import { addExpense, getSetting, setSetting } from './repository';
import { categories, type Expense, expenses, receiptShops } from './schema';
import { getActiveTrip } from './trips';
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
  return activeCategoryId(db, row?.categoryId ?? null);
}

/** The id if that category exists and neither it nor its group is archived, else null. */
function activeCategoryId(db: Db, id: string | null): string | null {
  if (!id) return null;
  const category = getCategory(db, id);
  if (!category || category.archived) return null;
  if (category.parentId !== null && getCategory(db, category.parentId)?.archived) return null;
  return category.id;
}

/** The fallback when no receipt category was chosen: the seed's "Other" group. */
const DEFAULT_RECEIPT_GROUP = 'Other';

/**
 * The category a scan from an unknown shop gets: the one chosen in Settings ('' = Uncategorized),
 * or, until one is chosen, the active "Other" group. An archived or removed choice = Uncategorized.
 */
export function receiptDefaultCategory(db: Db): string | null {
  const chosen = getSetting(db, 'receipt_category_id');
  if (chosen !== null) return activeCategoryId(db, chosen);
  const other = db
    .select({ id: categories.id })
    .from(categories)
    .where(
      and(
        isNull(categories.parentId),
        eq(categories.name, DEFAULT_RECEIPT_GROUP),
        eq(categories.archived, false),
      ),
    )
    .get();
  return other?.id ?? null;
}

/** Settings: the default category for scanned receipts (null = Uncategorized). */
export function setReceiptDefaultCategory(db: Db, categoryId: string | null): void {
  setSetting(db, 'receipt_category_id', categoryId ?? '');
}

/** The category a scanned receipt from this shop starts with: the shop's, else the default. */
export function receiptCategory(db: Db, shopId: string): string | null {
  return shopCategory(db, shopId) ?? receiptDefaultCategory(db);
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

export type ScanResult = { added: Expense } | { duplicate: Expense };

/**
 * F14 widget scan: saves a receipt at once, with no sheet. It gets the shop's category (else the
 * default receipt category) and the active trip, like the Add sheet would. The shop is not
 * remembered: nobody chose that category. A receipt already added is returned, not saved again.
 */
export function addScannedReceipt(db: Db, receipt: FiscalReceipt, now = new Date()): ScanResult {
  const duplicate = findReceiptExpense(db, receipt.receiptRef);
  if (duplicate) return { duplicate };
  const added = addExpense(
    db,
    {
      amountMinor: receipt.amountMinor,
      spentAt: receipt.spentAt,
      categoryId: receiptCategory(db, receipt.shopId),
      tripId: getActiveTrip(db)?.id ?? null,
      receiptRef: receipt.receiptRef,
    },
    now,
  );
  return { added };
}
