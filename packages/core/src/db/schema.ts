// SQLite schema — mirrors docs/REQUIREMENTS.md §4. Change it, then run `npm run db:generate`.
import { sql } from 'drizzle-orm';
import {
  type AnySQLiteColumn,
  check,
  index,
  integer,
  sqliteTable,
  text,
  uniqueIndex,
} from 'drizzle-orm/sqlite-core';

export const categories = sqliteTable('categories', {
  id: text('id').primaryKey(),
  name: text('name').notNull(),
  /** NULL = group, set = subcategory. Name uniqueness within a parent is enforced in the repository. */
  parentId: text('parent_id').references((): AnySQLiteColumn => categories.id),
  /** Hex colour; groups only, subcategories inherit. */
  color: text('color'),
  icon: text('icon'),
  sortOrder: integer('sort_order').notNull().default(0),
  archived: integer('archived', { mode: 'boolean' }).notNull().default(false),
});

export const recurringExpenses = sqliteTable('recurring_expenses', {
  id: text('id').primaryKey(),
  name: text('name').notNull(),
  /** NULL = varies. */
  defaultAmountMinor: integer('default_amount_minor'),
  categoryId: text('category_id')
    .notNull()
    .references(() => categories.id),
  active: integer('active', { mode: 'boolean' }).notNull().default(true),
  sortOrder: integer('sort_order').notNull().default(0),
  createdAt: text('created_at').notNull(),
  updatedAt: text('updated_at').notNull(),
});

/** F9: a trip tags expenses next to their category. ended_at NULL = the active trip. */
export const trips = sqliteTable('trips', {
  id: text('id').primaryKey(),
  name: text('name').notNull(),
  startedAt: text('started_at').notNull(),
  endedAt: text('ended_at'),
  createdAt: text('created_at').notNull(),
});

export const expenseStatuses = ['confirmed', 'needs_amount'] as const;
export type ExpenseStatus = (typeof expenseStatuses)[number];

export const expenses = sqliteTable(
  'expenses',
  {
    id: text('id').primaryKey(),
    /** 1.250,50 RSD → 125050 */
    amountMinor: integer('amount_minor').notNull(),
    currency: text('currency').notNull().default('RSD'),
    /** NULL = Uncategorized. */
    categoryId: text('category_id').references(() => categories.id),
    note: text('note'),
    /** Local ISO date-time, see src/lib/dates.ts. */
    spentAt: text('spent_at').notNull(),
    recurringId: text('recurring_id').references(() => recurringExpenses.id),
    /** 'YYYY-MM' period key. */
    recurringMonth: text('recurring_month'),
    status: text('status', { enum: expenseStatuses }).notNull().default('confirmed'),
    /** F9 trip tag; NULL = not on a trip. */
    tripId: text('trip_id').references(() => trips.id),
    /** F12: 'requestedBy-signedBy-totalCounter' of a scanned fiscal receipt; catches double scans. */
    receiptRef: text('receipt_ref'),
    createdAt: text('created_at').notNull(),
    updatedAt: text('updated_at').notNull(),
    /** Soft delete, so Undo works. */
    deletedAt: text('deleted_at'),
  },
  (t) => [
    check('ck_expenses_amount', sql`${t.amountMinor} >= 0`),
    check('ck_expenses_status', sql`${t.status} IN ('confirmed', 'needs_amount')`),
    uniqueIndex('ux_expenses_recurring')
      .on(t.recurringId, t.recurringMonth)
      .where(sql`${t.recurringId} IS NOT NULL`),
    index('ix_expenses_spent_at').on(t.spentAt),
    index('ix_expenses_category').on(t.categoryId, t.spentAt),
    index('ix_expenses_trip').on(t.tripId),
    index('ix_expenses_receipt').on(t.receiptRef),
  ],
);

export const settings = sqliteTable('settings', {
  key: text('key').primaryKey(),
  value: text('value').notNull(),
});

/**
 * Monthly budget, set from `month` ('YYYY-MM' period key) on until a later row changes it.
 * amount NULL = no budget from that month.
 */
export const budgets = sqliteTable(
  'budgets',
  {
    month: text('month').primaryKey(),
    amountMinor: integer('amount_minor'),
    updatedAt: text('updated_at').notNull(),
  },
  (t) => [check('ck_budgets_amount', sql`${t.amountMinor} IS NULL OR ${t.amountMinor} > 0`)],
);

/** F12: the category last chosen for a shop's receipts, pre-selected on the next scan. */
export const receiptShops = sqliteTable('receipt_shops', {
  shopId: text('shop_id').primaryKey(),
  /** NULL = Uncategorized. */
  categoryId: text('category_id').references(() => categories.id),
  updatedAt: text('updated_at').notNull(),
});

export type Category = typeof categories.$inferSelect;
export type RecurringExpense = typeof recurringExpenses.$inferSelect;
export type Expense = typeof expenses.$inferSelect;
export type Trip = typeof trips.$inferSelect;
export type Budget = typeof budgets.$inferSelect;
export type ReceiptShop = typeof receiptShops.$inferSelect;
