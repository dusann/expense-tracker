// JSON backup and restore (M7, §7 data safety). The file holds every table; restoring replaces all
// data in one transaction, so a failed restore leaves the app as it was.
import { asc, isNull, sql } from 'drizzle-orm';

import { type Language, type MessageKey, translate } from '../i18n';
import { toLocalIso } from '../lib/dates';

import { notifyDataChanged } from './changes';
import { loadLanguage } from './language';
import { readInChunks } from './chunked';
import {
  budgets,
  categories,
  expenses,
  expenseStatuses,
  receiptShops,
  recurringExpenses,
  settings,
  trips,
} from './schema';
import type { Budget, Category, Expense, ReceiptShop, RecurringExpense, Trip } from './schema';
import type { Db } from './types';

export const BACKUP_APP = 'expense-tracker';
/**
 * 2 added trips (F9), 3 monthly budgets, 4 scanned receipts (F12: receipt shops, expense receiptRef).
 * Older formats still restore (no trips / budgets / receipt shops).
 */
export const BACKUP_FORMAT = 4;

export type Backup = {
  app: typeof BACKUP_APP;
  format: typeof BACKUP_FORMAT;
  /** Local ISO date-time of the backup. */
  createdAt: string;
  settings: Record<string, string>;
  categories: Category[];
  recurringExpenses: RecurringExpense[];
  trips: Trip[];
  budgets: Budget[];
  receiptShops: ReceiptShop[];
  expenses: Expense[];
};

/** Which part of a backup is missing or damaged. */
export type BackupPart =
  'categories' | 'recurringExpenses' | 'trips' | 'budgets' | 'receiptShops' | 'expenses';

export type InvalidBackupReason =
  | { code: 'notJson' }
  | { code: 'notBackup' }
  | { code: 'unsupportedFormat'; format: string }
  | { code: 'damaged' }
  | { code: 'missingPart'; part: BackupPart }
  | { code: 'damagedRow'; part: BackupPart; row: number }
  | { code: 'missingParent' };

/** Why a file can't be restored. `message` is English; show `backupErrorText` to the user. */
export class InvalidBackupError extends Error {
  readonly reason: InvalidBackupReason;
  constructor(reason: InvalidBackupReason) {
    super(backupErrorText(reason, 'en'));
    this.name = 'InvalidBackupError';
    this.reason = reason;
  }
  get code(): InvalidBackupReason['code'] {
    return this.reason.code;
  }
}

/** The reason in a language, for the "Can't restore" toast. */
export function backupErrorText(
  error: InvalidBackupError | InvalidBackupReason,
  language: Language,
): string {
  const reason = error instanceof InvalidBackupError ? error.reason : error;
  const part = (p: BackupPart) => translate(language, `settings.backupPart.${p}`);
  switch (reason.code) {
    case 'unsupportedFormat':
      return translate(language, 'settings.backupError.unsupportedFormat', {
        format: reason.format,
      });
    case 'missingPart':
      return translate(language, 'settings.backupError.missingPart', { part: part(reason.part) });
    case 'damagedRow':
      return translate(language, 'settings.backupError.damagedRow', {
        part: part(reason.part),
        row: reason.row,
      });
    default:
      return translate(language, `settings.backupError.${reason.code}` satisfies MessageKey);
  }
}

/** Everything except soft-deleted expenses (they would be purged anyway). */
export function createBackup(db: Db, now = new Date()): Backup {
  return {
    app: BACKUP_APP,
    format: BACKUP_FORMAT,
    createdAt: toLocalIso(now),
    settings: Object.fromEntries(
      db
        .select()
        .from(settings)
        .all()
        .map((s) => [s.key, s.value]),
    ),
    categories: db.select().from(categories).all(),
    recurringExpenses: db.select().from(recurringExpenses).all(),
    trips: db.select().from(trips).all(),
    budgets: db.select().from(budgets).all(),
    receiptShops: db.select().from(receiptShops).all(),
    expenses: readInChunks((limit, offset) =>
      db
        .select()
        .from(expenses)
        .where(isNull(expenses.deletedAt))
        .orderBy(asc(sql`${expenses}.rowid`))
        .limit(limit)
        .offset(offset)
        .all(),
    ),
  };
}

export const backupFileName = (now = new Date()) =>
  `expense-tracker-backup_${toLocalIso(now).slice(0, 10)}.json`;

// ---------- Validation ----------

const isObject = (v: unknown): v is Record<string, unknown> =>
  typeof v === 'object' && v !== null && !Array.isArray(v);
const str = (v: unknown) => typeof v === 'string';
const optStr = (v: unknown) => v === null || typeof v === 'string';
const int = (v: unknown) => Number.isInteger(v);
const optInt = (v: unknown) => v === null || Number.isInteger(v);
const bool = (v: unknown) => typeof v === 'boolean';
const ISO = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}$/;

function check<T>(
  rows: unknown,
  part: BackupPart,
  valid: (row: Record<string, unknown>) => boolean,
): T[] {
  if (!Array.isArray(rows)) throw new InvalidBackupError({ code: 'missingPart', part });
  rows.forEach((row, i) => {
    if (!isObject(row) || !valid(row))
      throw new InvalidBackupError({ code: 'damagedRow', part, row: i + 1 });
  });
  return rows as T[];
}

/** Parses and validates a backup file's text. Throws InvalidBackupError with a short reason. */
export function parseBackup(text: string): Backup {
  let data: unknown;
  try {
    data = JSON.parse(text);
  } catch {
    throw new InvalidBackupError({ code: 'notJson' });
  }
  if (!isObject(data) || data.app !== BACKUP_APP) {
    throw new InvalidBackupError({ code: 'notBackup' });
  }
  const format = data.format;
  if (format !== 1 && format !== 2 && format !== 3 && format !== BACKUP_FORMAT) {
    throw new InvalidBackupError({ code: 'unsupportedFormat', format: String(data.format) });
  }
  if (!str(data.createdAt) || !isObject(data.settings))
    throw new InvalidBackupError({ code: 'damaged' });

  const cats = check<Category>(
    data.categories,
    'categories',
    (r) =>
      str(r.id) &&
      str(r.name) &&
      optStr(r.parentId) &&
      optStr(r.color) &&
      optStr(r.icon) &&
      int(r.sortOrder) &&
      bool(r.archived),
  );
  const ids = new Set(cats.map((c) => c.id));
  if (cats.some((c) => c.parentId !== null && !ids.has(c.parentId))) {
    throw new InvalidBackupError({ code: 'missingParent' });
  }
  const recurring = check<RecurringExpense>(
    data.recurringExpenses,
    'recurringExpenses',
    (r) =>
      str(r.id) &&
      str(r.name) &&
      optInt(r.defaultAmountMinor) &&
      str(r.categoryId) &&
      ids.has(r.categoryId as string) &&
      bool(r.active) &&
      int(r.sortOrder) &&
      str(r.createdAt) &&
      str(r.updatedAt),
  );
  const recurringIds = new Set(recurring.map((r) => r.id));
  const tripRows =
    data.format === 1
      ? []
      : check<Trip>(
          data.trips,
          'trips',
          (r) =>
            str(r.id) && str(r.name) && str(r.startedAt) && optStr(r.endedAt) && str(r.createdAt),
        );
  const tripIds = new Set(tripRows.map((t) => t.id));
  const budgetRows =
    format < 3
      ? []
      : check<Budget>(
          data.budgets,
          'budgets',
          (r) =>
            str(r.month) &&
            /^\d{4}-\d{2}$/.test(r.month as string) &&
            (r.amountMinor === null || (int(r.amountMinor) && (r.amountMinor as number) > 0)) &&
            str(r.updatedAt),
        );
  const shopRows =
    format < 4
      ? []
      : check<ReceiptShop>(
          data.receiptShops,
          'receiptShops',
          (r) =>
            str(r.shopId) &&
            (r.categoryId === null || (str(r.categoryId) && ids.has(r.categoryId as string))) &&
            str(r.updatedAt),
        );
  // Format 1 expenses have no trip tag, formats 1–3 no receipt reference.
  const expenseRows = Array.isArray(data.expenses)
    ? data.expenses.map((e) =>
        isObject(e)
          ? {
              ...e,
              ...(format === 1 && { tripId: null }),
              ...(format < 4 && { receiptRef: null }),
            }
          : e,
      )
    : data.expenses;
  const rows = check<Expense>(
    expenseRows,
    'expenses',
    (r) =>
      str(r.id) &&
      int(r.amountMinor) &&
      (r.amountMinor as number) >= 0 &&
      str(r.currency) &&
      (r.categoryId === null || (str(r.categoryId) && ids.has(r.categoryId as string))) &&
      optStr(r.note) &&
      str(r.spentAt) &&
      ISO.test(r.spentAt as string) &&
      (r.recurringId === null || recurringIds.has(r.recurringId as string)) &&
      optStr(r.recurringMonth) &&
      (r.tripId === null || tripIds.has(r.tripId as string)) &&
      optStr(r.receiptRef) &&
      expenseStatuses.includes(r.status as never) &&
      str(r.createdAt) &&
      str(r.updatedAt) &&
      optStr(r.deletedAt),
  );
  return {
    app: BACKUP_APP,
    format: BACKUP_FORMAT,
    createdAt: data.createdAt as string,
    settings: Object.fromEntries(
      Object.entries(data.settings).filter(([, v]) => typeof v === 'string'),
    ) as Record<string, string>,
    categories: cats,
    recurringExpenses: recurring,
    trips: tripRows,
    budgets: budgetRows,
    receiptShops: shopRows,
    expenses: rows,
  };
}

// ---------- Restore ----------

/** Rows per INSERT: few sync calls on web (SharedArrayBuffer limit, see CLAUDE.md). */
const BATCH = 100;

function insertBatched<T>(rows: T[], insert: (chunk: T[]) => void) {
  for (let i = 0; i < rows.length; i += BATCH) insert(rows.slice(i, i + BATCH));
}

/** Replaces all data with the backup, in one transaction. */
export function restoreBackup(db: Db, backup: Backup): void {
  // Groups before subcategories (foreign keys).
  const orderedCategories = [
    ...backup.categories.filter((c) => c.parentId === null),
    ...backup.categories.filter((c) => c.parentId !== null),
  ];
  db.transaction((tx) => {
    tx.delete(expenses).run();
    tx.delete(recurringExpenses).run();
    tx.delete(trips).run();
    tx.delete(budgets).run();
    tx.delete(receiptShops).run();
    tx.delete(categories).run();
    tx.delete(settings).run();
    insertBatched(orderedCategories, (chunk) => tx.insert(categories).values(chunk).run());
    insertBatched(backup.recurringExpenses, (chunk) =>
      tx.insert(recurringExpenses).values(chunk).run(),
    );
    insertBatched(backup.trips, (chunk) => tx.insert(trips).values(chunk).run());
    insertBatched(backup.budgets, (chunk) => tx.insert(budgets).values(chunk).run());
    insertBatched(backup.receiptShops, (chunk) => tx.insert(receiptShops).values(chunk).run());
    insertBatched(backup.expenses, (chunk) => tx.insert(expenses).values(chunk).run());
    const restored = { ...backup.settings, last_backup_at: backup.createdAt };
    tx.insert(settings)
      .values(Object.entries(restored).map(([key, value]) => ({ key, value })))
      .run();
  });
  loadLanguage(db); // the backup's language, or English for backups made before F11
  notifyDataChanged();
}

/** For the Home reminder (§7): no backup in 30 days, once there's something worth backing up. */
export function backupIsDue(
  lastBackupAt: string | null,
  firstExpenseDay: string | null,
  now: Date,
): boolean {
  if (firstExpenseDay === null) return false;
  const cutoff = new Date(now.getFullYear(), now.getMonth(), now.getDate() - 30);
  const since = lastBackupAt ?? `${firstExpenseDay}T00:00:00`;
  return since < toLocalIso(cutoff);
}
