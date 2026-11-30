// F8 recurring expenses: the template, monthly generation (§5) and the Home card summary.
import { and, asc, eq, inArray, isNull, sql } from 'drizzle-orm';
import { alias } from 'drizzle-orm/sqlite-core';

import { periodsToGenerate, planRecurring, type PlannedExpense } from '@/domain/recurring';
import { type PeriodKey, periodKeyFor, toLocalIso } from '@/lib/dates';
import { newId } from '@/lib/id';

import { notifyDataChanged } from './changes';
import { getCurrency, getMonthStartDay, getSetting, setSetting } from './repository';
import { categories, expenses, type RecurringExpense, recurringExpenses } from './schema';
import type { Db } from './types';

/** Rows per INSERT: keeps the number of sync calls low (web SharedArrayBuffer limit). */
const BATCH = 100;

function insertPlanned(db: Db, planned: PlannedExpense[], stamp: string, currency: string): number {
  let inserted = 0;
  for (let i = 0; i < planned.length; i += BATCH) {
    inserted += db
      .insert(expenses)
      .values(
        planned.slice(i, i + BATCH).map((p) => ({
          ...p,
          id: newId(),
          currency,
          createdAt: stamp,
          updatedAt: stamp,
        })),
      )
      .onConflictDoNothing() // the unique (recurring_id, recurring_month) index makes reruns safe
      .returning({ id: expenses.id })
      .all().length;
  }
  return inserted;
}

/**
 * §5: adds every active item for each period after `last_generated_month` up to the current one
 * (first run: current period only; at most 12 back-filled). Returns how many entries were added.
 */
export function generateRecurring(db: Db, now = new Date()): number {
  const monthStartDay = getMonthStartDay(db);
  const current = periodKeyFor(now, monthStartDay);
  const periods = periodsToGenerate(getSetting(db, 'last_generated_month'), current);
  if (periods.length === 0) return 0;

  const items = db.select().from(recurringExpenses).all();
  const added = db.transaction((tx) => {
    const count = insertPlanned(
      tx,
      planRecurring(items, periods, monthStartDay),
      toLocalIso(now),
      getCurrency(tx),
    );
    setSetting(tx, 'last_generated_month', current);
    return count;
  });
  notifyDataChanged();
  return added;
}

// ---------- Template ----------

export type RecurringInput = {
  name: string;
  /** null = varies. */
  defaultAmountMinor: number | null;
  categoryId: string;
};

function assertInput(input: RecurringInput): void {
  if (!input.name.trim()) throw new Error('A recurring expense needs a name');
  const amount = input.defaultAmountMinor;
  if (amount !== null && (!Number.isInteger(amount) || amount < 0)) {
    throw new Error(`Amount must be integer minor units ≥ 0, got ${amount}`);
  }
}

/**
 * Adds a template item. It starts next month, unless `alsoCurrentPeriod` (§5 rule 5) also adds it
 * to the running month right away.
 */
export function addRecurring(
  db: Db,
  input: RecurringInput,
  { alsoCurrentPeriod = false } = {},
  now = new Date(),
): RecurringExpense {
  assertInput(input);
  const stamp = toLocalIso(now);
  const item = db.transaction((tx) => {
    const last = tx
      .select({ max: sql<number | null>`max(${recurringExpenses.sortOrder})` })
      .from(recurringExpenses)
      .get();
    const row = tx
      .insert(recurringExpenses)
      .values({
        id: newId(),
        name: input.name.trim(),
        defaultAmountMinor: input.defaultAmountMinor,
        categoryId: input.categoryId,
        active: true,
        sortOrder: (last?.max ?? -1) + 1,
        createdAt: stamp,
        updatedAt: stamp,
      })
      .returning()
      .get();
    if (alsoCurrentPeriod) {
      const monthStartDay = getMonthStartDay(tx);
      insertPlanned(
        tx,
        planRecurring([row], [periodKeyFor(now, monthStartDay)], monthStartDay),
        stamp,
        getCurrency(tx),
      );
    }
    return row;
  });
  notifyDataChanged();
  return item;
}

/** Edits the template only: entries it already created are never changed (F8). */
export function updateRecurring(
  db: Db,
  id: string,
  patch: Partial<RecurringInput> & { active?: boolean },
  now = new Date(),
): RecurringExpense {
  const current = getRecurring(db, id);
  if (!current) throw new Error(`Recurring expense ${id} not found`);
  const next = { ...current, ...patch, name: (patch.name ?? current.name).trim() };
  assertInput(next);
  const row = db
    .update(recurringExpenses)
    .set({
      name: next.name,
      defaultAmountMinor: next.defaultAmountMinor,
      categoryId: next.categoryId,
      active: next.active,
      updatedAt: toLocalIso(now),
    })
    .where(eq(recurringExpenses.id, id))
    .returning()
    .get();
  notifyDataChanged();
  return row!;
}

export function getRecurring(db: Db, id: string): RecurringExpense | undefined {
  return db.select().from(recurringExpenses).where(eq(recurringExpenses.id, id)).get();
}

export type DeletedRecurring = { item: RecurringExpense; expenseIds: string[] };

/**
 * Deletes a template item but keeps the entries it created (they're history): they are unlinked
 * so the foreign key allows the delete. Returns what `restoreRecurring` needs for Undo.
 */
export function deleteRecurring(db: Db, id: string): DeletedRecurring {
  const result = db.transaction((tx) => {
    const item = tx.select().from(recurringExpenses).where(eq(recurringExpenses.id, id)).get();
    if (!item) throw new Error(`Recurring expense ${id} not found`);
    const linked = tx
      .update(expenses)
      .set({ recurringId: null })
      .where(eq(expenses.recurringId, id))
      .returning({ id: expenses.id })
      .all();
    tx.delete(recurringExpenses).where(eq(recurringExpenses.id, id)).run();
    return { item, expenseIds: linked.map((e) => e.id) };
  });
  notifyDataChanged();
  return result;
}

/** Undo for deleteRecurring: puts the item back and re-links its entries. */
export function restoreRecurring(db: Db, deleted: DeletedRecurring): void {
  db.transaction((tx) => {
    tx.insert(recurringExpenses).values(deleted.item).run();
    for (let i = 0; i < deleted.expenseIds.length; i += BATCH) {
      tx.update(expenses)
        .set({ recurringId: deleted.item.id })
        .where(inArray(expenses.id, deleted.expenseIds.slice(i, i + BATCH)))
        .run();
    }
  });
  notifyDataChanged();
}

export type RecurringItemRow = RecurringExpense & {
  categoryName: string;
  categoryIcon: string | null;
  groupId: string;
  groupName: string;
  groupColor: string | null;
};

export type RecurringCategory = {
  categoryId: string;
  name: string;
  icon: string | null;
  items: RecurringItemRow[];
  /** Sum of active fixed amounts. */
  subtotalMinor: number;
};

export type RecurringOverview = {
  categories: RecurringCategory[];
  /** Sum of active fixed amounts: what's added automatically each month. */
  monthlyTotalMinor: number;
  activeCount: number;
  pausedCount: number;
  /** The groups the items count under (usually just Recurring Expenses). */
  groups: { id: string; name: string; color: string | null }[];
};

const groupCat = alias(categories, 'grp');

/** The template grouped by category (in group, then category order) with subtotals (F8). */
export function recurringOverview(db: Db): RecurringOverview {
  const rows: RecurringItemRow[] = db
    .select({
      item: recurringExpenses,
      categoryName: categories.name,
      categoryIcon: categories.icon,
      groupId: sql<string>`coalesce(${groupCat.id}, ${categories.id})`,
      groupName: sql<string>`coalesce(${groupCat.name}, ${categories.name})`,
      groupColor: sql<string | null>`coalesce(${groupCat.color}, ${categories.color})`,
    })
    .from(recurringExpenses)
    .innerJoin(categories, eq(recurringExpenses.categoryId, categories.id))
    .leftJoin(groupCat, eq(groupCat.id, categories.parentId))
    .orderBy(
      asc(sql`coalesce(${groupCat.sortOrder}, ${categories.sortOrder})`),
      asc(sql`${categories.parentId} IS NOT NULL`),
      asc(categories.sortOrder),
      asc(recurringExpenses.sortOrder),
    )
    .all()
    .map(({ item, ...rest }) => ({ ...item, ...rest }));

  const byCategory = new Map<string, RecurringCategory>();
  const groups = new Map<string, { id: string; name: string; color: string | null }>();
  for (const row of rows) {
    const category = byCategory.get(row.categoryId) ?? {
      categoryId: row.categoryId,
      name: row.categoryName,
      icon: row.categoryIcon,
      items: [],
      subtotalMinor: 0,
    };
    category.items.push(row);
    if (row.active) category.subtotalMinor += row.defaultAmountMinor ?? 0;
    byCategory.set(row.categoryId, category);
    groups.set(row.groupId, { id: row.groupId, name: row.groupName, color: row.groupColor });
  }
  const list = [...byCategory.values()];
  return {
    categories: list,
    monthlyTotalMinor: list.reduce((sum, c) => sum + c.subtotalMinor, 0),
    activeCount: rows.filter((r) => r.active).length,
    pausedCount: rows.filter((r) => !r.active).length,
    groups: [...groups.values()],
  };
}

// ---------- Home card ----------

export type GeneratedSummary = {
  /** Entries generated for the period (not deleted). */
  count: number;
  /** Confirmed amount they added. */
  addedMinor: number;
  /** Generated entries still waiting for an amount, in template order. */
  needsAmount: { id: string; note: string | null; categoryName: string | null }[];
};

/** What recurring generation added to a period — for Home's "Recurring expenses added" card. */
export function generatedSummary(db: Db, period: PeriodKey): GeneratedSummary {
  const rows = db
    .select({
      id: expenses.id,
      note: expenses.note,
      amountMinor: expenses.amountMinor,
      status: expenses.status,
      categoryName: categories.name,
    })
    .from(expenses)
    .leftJoin(categories, eq(expenses.categoryId, categories.id))
    .leftJoin(recurringExpenses, eq(expenses.recurringId, recurringExpenses.id))
    .where(
      and(
        eq(expenses.recurringMonth, period),
        sql`${expenses.recurringId} IS NOT NULL`,
        isNull(expenses.deletedAt),
      ),
    )
    // Generated entries share a date and creation time: order by the template's own order.
    .orderBy(asc(expenses.spentAt), asc(recurringExpenses.sortOrder), asc(expenses.id))
    .all();
  return {
    count: rows.length,
    addedMinor: rows
      .filter((r) => r.status === 'confirmed')
      .reduce((sum, r) => sum + r.amountMinor, 0),
    needsAmount: rows
      .filter((r) => r.status === 'needs_amount')
      .map(({ id, note, categoryName }) => ({ id, note, categoryName })),
  };
}
