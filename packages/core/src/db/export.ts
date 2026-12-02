// Loads what the Excel export needs for a period: confirmed expenses and recurring plans.
import { and, eq, isNull, sql } from 'drizzle-orm';

import type { ExportInput } from '../export/workbook';
import { type ExportPeriod, resolveExport } from '../export/period';
import { type Language, localeFor, translate } from '../i18n';
import { parseLocalIso, periodKeyFor } from '../lib/dates';

import { readInChunks } from './chunked';
import { recurringOverview } from './recurring';
import { getLanguage } from './language';
import { getCurrency, getMonthStartDay, listExpenses } from './repository';
import { expenses } from './schema';
import type { Db } from './types';

/** The day of the oldest confirmed expense, or null when there are none. */
export function firstExpenseDay(db: Db): string | null {
  const row = db
    .select({ first: sql<string | null>`min(${expenses.spentAt})` })
    .from(expenses)
    .where(and(isNull(expenses.deletedAt), eq(expenses.status, 'confirmed')))
    .get();
  return row?.first ? row.first.slice(0, 10) : null;
}

/** @param language of the workbook's text and period label; default: the saved language. */
export function loadExport(
  db: Db,
  period: ExportPeriod,
  now = new Date(),
  language: Language = getLanguage(db),
) {
  const monthStartDay = getMonthStartDay(db);
  const resolved = resolveExport(
    period,
    monthStartDay,
    now,
    firstExpenseDay(db),
    localeFor(language),
  );
  const months = resolved.months.length;

  // Planned = the current recurring template × the months in the export.
  const plans = new Map<
    string,
    { plannedMinor: number; plannedBySubcategory: Record<string, number> }
  >();
  for (const category of recurringOverview(db).categories) {
    for (const item of category.items) {
      if (!item.active || item.defaultAmountMinor === null) continue;
      const amount = item.defaultAmountMinor * months;
      const plan = plans.get(item.groupName) ?? { plannedMinor: 0, plannedBySubcategory: {} };
      plan.plannedMinor += amount;
      if (item.categoryId !== item.groupId) {
        plan.plannedBySubcategory[item.categoryName] =
          (plan.plannedBySubcategory[item.categoryName] ?? 0) + amount;
      }
      plans.set(item.groupName, plan);
    }
  }

  const input: ExportInput = {
    language,
    periodLabel: resolved.label,
    exportedAt: now,
    currency: getCurrency(db),
    days: resolved.days,
    months: resolved.months,
    groups: [...plans.entries()].map(([name, plan]) => ({ name, ...plan })),
    entries: readInChunks((limit, offset) => listExpenses(db, resolved.range, { limit, offset }))
      .filter((e) => e.status === 'confirmed')
      .reverse() // oldest first
      .map((e) => ({
        spentAt: e.spentAt,
        amountMinor: e.amountMinor,
        group: e.groupName ?? translate(language, 'common.uncategorized'),
        category: e.categoryId && e.categoryId !== e.groupId ? (e.categoryName ?? '') : '',
        note: e.note ?? '',
        month: periodKeyFor(parseLocalIso(e.spentAt), monthStartDay),
        trip: e.tripName ?? '',
      })),
  };
  return { input, fileName: resolved.fileName, label: resolved.label };
}
