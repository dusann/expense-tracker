// Data access. Synchronous on purpose: Drizzle's expo-sqlite driver is sync, and so are sql.js tests.
// Totals are always computed with SQL SUM over confirmed, not-deleted expenses — never cached.
import { and, asc, desc, eq, gte, isNull, lt, or, sql } from 'drizzle-orm';
import { alias } from 'drizzle-orm/sqlite-core';

import { assertMonthStartDay, type PeriodRange, toLocalIso } from '../lib/dates';
import { newId } from '../lib/id';

import { shopIdOfReceiptRef } from '../receipts/fiscalQr';

import { notifyDataChanged } from './changes';
import { rememberShopCategory } from './receipts';
import { categories, type Category, type Expense, expenses, settings, trips } from './schema';
import type { Db } from './types';

// ---------- Settings ----------

export type SettingKey =
  | 'currency'
  | 'month_start_day'
  | 'last_category_id'
  | 'last_generated_month'
  | 'last_backup_at'
  | 'language'
  /** F12: default category for scanned receipts; '' = Uncategorized, unset = the Other group. */
  | 'receipt_category_id';

export const DEFAULT_CURRENCY = 'RSD';
export const DEFAULT_MONTH_START_DAY = 1;

export function getSetting(db: Db, key: SettingKey): string | null {
  const row = db.select().from(settings).where(eq(settings.key, key)).get();
  return row?.value ?? null;
}

export function setSetting(db: Db, key: SettingKey, value: string): void {
  db.insert(settings)
    .values({ key, value })
    .onConflictDoUpdate({ target: settings.key, set: { value } })
    .run();
  notifyDataChanged();
}

export function getCurrency(db: Db): string {
  return getSetting(db, 'currency') ?? DEFAULT_CURRENCY;
}

export function getMonthStartDay(db: Db): number {
  const value = getSetting(db, 'month_start_day');
  return value == null ? DEFAULT_MONTH_START_DAY : Number(value);
}

export function setMonthStartDay(db: Db, day: number): void {
  assertMonthStartDay(day);
  setSetting(db, 'month_start_day', String(day));
}

// ---------- Categories ----------

export function listCategories(db: Db, { includeArchived = false } = {}): Category[] {
  return db
    .select()
    .from(categories)
    .where(includeArchived ? undefined : eq(categories.archived, false))
    .orderBy(asc(categories.sortOrder), asc(categories.name))
    .all();
}

/** Active groups (top-level categories) in their stable order — e.g. the Entries filter chips. */
export function listGroups(db: Db): Category[] {
  return db
    .select()
    .from(categories)
    .where(and(isNull(categories.parentId), eq(categories.archived, false)))
    .orderBy(asc(categories.sortOrder), asc(categories.name))
    .all();
}

/** Groups for the Add sheet's chips: the last-used group (or a subcategory's group) first. */
export function listChipGroups(db: Db): Category[] {
  const groups = listGroups(db);
  const lastId = getSetting(db, 'last_category_id');
  const last = lastId
    ? db.select().from(categories).where(eq(categories.id, lastId)).get()
    : undefined;
  const lastGroupId = last?.parentId ?? last?.id;
  const index = groups.findIndex((g) => g.id === lastGroupId);
  if (index <= 0) return groups;
  return [groups[index]!, ...groups.slice(0, index), ...groups.slice(index + 1)];
}

// ---------- Expenses ----------

export type NewExpense = {
  amountMinor: number;
  categoryId?: string | null;
  note?: string | null;
  /** Local ISO date-time; defaults to now. */
  spentAt?: string;
  /** F9 trip tag. */
  tripId?: string | null;
  /** F12: reference of the scanned fiscal receipt. */
  receiptRef?: string | null;
  /** F12: the scanned receipt's shop; its category is remembered for the next scan. */
  shopId?: string | null;
};

function assertAmount(amountMinor: number): void {
  if (!Number.isInteger(amountMinor) || amountMinor <= 0) {
    throw new Error(`Amount must be a positive integer in minor units, got ${amountMinor}`);
  }
}

const cleanNote = (note: string | null | undefined) => note?.trim() || null;

/** F1 quick add. Amount is required (> 0); remembers the category for the chip order. */
export function addExpense(db: Db, input: NewExpense, now = new Date()): Expense {
  assertAmount(input.amountMinor);
  const stamp = toLocalIso(now);
  const expense = db.transaction((tx) => {
    const row = tx
      .insert(expenses)
      .values({
        id: newId(),
        amountMinor: input.amountMinor,
        currency: getCurrency(tx),
        categoryId: input.categoryId ?? null,
        note: cleanNote(input.note),
        spentAt: input.spentAt ?? stamp,
        tripId: input.tripId ?? null,
        receiptRef: input.receiptRef ?? null,
        status: 'confirmed',
        createdAt: stamp,
        updatedAt: stamp,
      })
      .returning()
      .get();
    if (input.categoryId) setSetting(tx, 'last_category_id', input.categoryId);
    if (input.shopId) rememberShopCategory(tx, input.shopId, input.categoryId ?? null, now);
    return row;
  });
  notifyDataChanged();
  return expense;
}

export type ExpensePatch = Partial<
  Pick<NewExpense, 'amountMinor' | 'categoryId' | 'note' | 'spentAt' | 'tripId'>
>;

/**
 * Edits an expense. Filling in the amount of a `needs_amount` entry confirms it (§5 rule 4).
 * Generated entries are edited like any other; the recurring template is never touched.
 * Changing a scanned receipt's category remembers it for the shop's next receipts (F12).
 */
export function updateExpense(db: Db, id: string, patch: ExpensePatch, now = new Date()): Expense {
  if (patch.amountMinor !== undefined) assertAmount(patch.amountMinor);
  const before =
    patch.categoryId !== undefined
      ? db
          .select({ categoryId: expenses.categoryId, receiptRef: expenses.receiptRef })
          .from(expenses)
          .where(eq(expenses.id, id))
          .get()
      : undefined;
  const row = db
    .update(expenses)
    .set({
      ...(patch.amountMinor !== undefined && {
        amountMinor: patch.amountMinor,
        status: 'confirmed' as const,
      }),
      ...(patch.categoryId !== undefined && { categoryId: patch.categoryId }),
      ...(patch.note !== undefined && { note: cleanNote(patch.note) }),
      ...(patch.spentAt !== undefined && { spentAt: patch.spentAt }),
      ...(patch.tripId !== undefined && { tripId: patch.tripId }),
      updatedAt: toLocalIso(now),
    })
    .where(and(eq(expenses.id, id), isNull(expenses.deletedAt)))
    .returning()
    .get();
  if (!row) throw new Error(`Expense ${id} not found`);
  if (before?.receiptRef && before.categoryId !== row.categoryId) {
    rememberShopCategory(db, shopIdOfReceiptRef(before.receiptRef), row.categoryId, now);
  }
  notifyDataChanged();
  return row;
}

/** Soft delete; `restoreExpense` is the Undo. */
export function deleteExpense(db: Db, id: string, now = new Date()): void {
  db.update(expenses)
    .set({ deletedAt: toLocalIso(now) })
    .where(eq(expenses.id, id))
    .run();
  notifyDataChanged();
}

export function restoreExpense(db: Db, id: string): void {
  db.update(expenses).set({ deletedAt: null }).where(eq(expenses.id, id)).run();
  notifyDataChanged();
}

/** Undo for an edit: writes back every editable field exactly as it was (including status). */
export function restoreExpenseSnapshot(db: Db, snapshot: Expense): void {
  const { id, amountMinor, categoryId, note, spentAt, status, tripId, updatedAt } = snapshot;
  db.update(expenses)
    .set({ amountMinor, categoryId, note, spentAt, status, tripId, updatedAt })
    .where(eq(expenses.id, id))
    .run();
  notifyDataChanged();
}

export function getExpense(db: Db, id: string): Expense | undefined {
  return db
    .select()
    .from(expenses)
    .where(and(eq(expenses.id, id), isNull(expenses.deletedAt)))
    .get();
}

export const PURGE_AFTER_DAYS = 30;

/** Permanently removes expenses deleted more than 30 days ago. Run on app start. */
export function purgeDeleted(db: Db, now = new Date()): number {
  const cutoff = new Date(now);
  cutoff.setDate(cutoff.getDate() - PURGE_AFTER_DAYS);
  const purged = db
    .delete(expenses)
    .where(lt(expenses.deletedAt, toLocalIso(cutoff)))
    .returning({ id: expenses.id })
    .all().length;
  if (purged > 0) notifyDataChanged();
  return purged;
}

// ---------- Queries ----------

const groups = alias(categories, 'grp');
/** The expense's group: its category's parent, or the category itself when it is a group. */
const groupIdExpr = sql<string | null>`coalesce(${categories.parentId}, ${categories.id})`;

const inRange = (range: PeriodRange) =>
  and(gte(expenses.spentAt, range.start), lt(expenses.spentAt, range.end));

const counted = (range: PeriodRange) =>
  and(isNull(expenses.deletedAt), eq(expenses.status, 'confirmed'), inRange(range));

/** groupId undefined = all; null = Uncategorized only. */
const inGroup = (groupId: string | null | undefined) => {
  if (groupId === undefined) return undefined;
  if (groupId === null) return isNull(expenses.categoryId);
  return or(eq(categories.id, groupId), eq(categories.parentId, groupId));
};

export type ExpenseRow = Pick<
  Expense,
  | 'id'
  | 'amountMinor'
  | 'currency'
  | 'note'
  | 'spentAt'
  | 'status'
  | 'categoryId'
  | 'recurringId'
  | 'tripId'
> & {
  /** Name of the category itself (a group or a subcategory). */
  categoryName: string | null;
  groupId: string | null;
  groupName: string | null;
  /** Group colour; null for Uncategorized. */
  color: string | null;
  /** F9 trip name, if tagged. */
  tripName: string | null;
};

/** tripId undefined = any; a string = only that trip's expenses. */
const inTrip = (tripId: string | undefined) =>
  tripId === undefined ? undefined : eq(expenses.tripId, tripId);

/**
 * Expenses in a period (not deleted, any status), newest first. Without `limit` everything is read in
 * one go: for large ranges use `readInChunks` (web caps one result at ~1 MB).
 */
export function listExpenses(
  db: Db,
  range: PeriodRange,
  {
    groupId,
    limit,
    offset = 0,
    tripId,
  }: { groupId?: string | null; limit?: number; offset?: number; tripId?: string } = {},
): ExpenseRow[] {
  const query = db
    .select({
      id: expenses.id,
      amountMinor: expenses.amountMinor,
      currency: expenses.currency,
      note: expenses.note,
      spentAt: expenses.spentAt,
      status: expenses.status,
      categoryId: expenses.categoryId,
      recurringId: expenses.recurringId,
      tripId: expenses.tripId,
      tripName: trips.name,
      categoryName: categories.name,
      groupId: groups.id,
      groupName: groups.name,
      color: groups.color,
    })
    .from(expenses)
    .leftJoin(categories, eq(expenses.categoryId, categories.id))
    .leftJoin(groups, eq(groups.id, groupIdExpr))
    .leftJoin(trips, eq(expenses.tripId, trips.id))
    .where(and(isNull(expenses.deletedAt), inRange(range), inGroup(groupId), inTrip(tripId)))
    // rowid breaks ties in insertion order and keeps offset paging stable.
    .orderBy(desc(expenses.spentAt), desc(expenses.createdAt), desc(sql`${expenses}.rowid`));
  return limit === undefined ? query.all() : query.limit(limit).offset(offset).all();
}

const sumAmount = sql<number>`coalesce(sum(${expenses.amountMinor}), 0)`;

/** Total of confirmed expenses in a period, optionally for one group (incl. its subcategories). */
export function periodTotal(db: Db, range: PeriodRange, groupId?: string | null): number {
  const row = db
    .select({ total: sumAmount })
    .from(expenses)
    .leftJoin(categories, eq(expenses.categoryId, categories.id))
    .where(and(counted(range), inGroup(groupId)))
    .get();
  return row?.total ?? 0;
}

export type GroupTotal = {
  /** null = Uncategorized. */
  groupId: string | null;
  name: string | null;
  color: string | null;
  totalMinor: number;
  count: number;
};

/** Per-group totals (subcategories roll up into their group), largest first. */
export function groupTotals(
  db: Db,
  range: PeriodRange,
  { tripId }: { tripId?: string } = {},
): GroupTotal[] {
  return db
    .select({
      groupId: groups.id,
      name: groups.name,
      color: groups.color,
      totalMinor: sumAmount,
      count: sql<number>`count(*)`,
    })
    .from(expenses)
    .leftJoin(categories, eq(expenses.categoryId, categories.id))
    .leftJoin(groups, eq(groups.id, groupIdExpr))
    .where(and(counted(range), inTrip(tripId)))
    .groupBy(groups.id)
    .orderBy(desc(sumAmount), asc(groups.sortOrder))
    .all();
}

export type DailyTotal = { day: string; totalMinor: number };

/**
 * Totals per calendar day ('YYYY-MM-DD') that has spending, oldest first. `withoutRecurring`
 * leaves out entries generated from recurring templates (the Dashboard's daily chart).
 */
export function dailyTotals(
  db: Db,
  range: PeriodRange,
  {
    groupId,
    tripId,
    withoutRecurring = false,
  }: { groupId?: string | null; tripId?: string; withoutRecurring?: boolean } = {},
): DailyTotal[] {
  const day = sql<string>`substr(${expenses.spentAt}, 1, 10)`;
  return db
    .select({ day, totalMinor: sumAmount })
    .from(expenses)
    .leftJoin(categories, eq(expenses.categoryId, categories.id))
    .where(
      and(
        counted(range),
        inGroup(groupId),
        inTrip(tripId),
        withoutRecurring ? isNull(expenses.recurringId) : undefined,
      ),
    )
    .groupBy(day)
    .orderBy(asc(day))
    .all();
}
