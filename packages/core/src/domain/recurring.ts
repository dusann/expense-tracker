// F8 / §5 recurring generation, as pure functions. The repository applies the plan with
// INSERT OR IGNORE, so the unique index on (recurring_id, recurring_month) makes reruns safe.
import { type PeriodKey, periodRange, shiftPeriod } from '../lib/dates';

/** At most this many periods are back-filled after a long break (§5 step 2). */
export const MAX_BACKFILL = 12;

export type TemplateItem = {
  id: string;
  name: string;
  /** null = varies. */
  defaultAmountMinor: number | null;
  categoryId: string;
  active: boolean;
};

export type PlannedExpense = {
  recurringId: string;
  recurringMonth: PeriodKey;
  categoryId: string;
  note: string;
  amountMinor: number;
  status: 'confirmed' | 'needs_amount';
  /** Local ISO date-time: the period's first moment. */
  spentAt: string;
};

/**
 * Periods to generate, oldest first. First launch (nothing generated yet): the current period only.
 * Otherwise every period after the last generated one up to the current one, at most MAX_BACKFILL.
 */
export function periodsToGenerate(
  lastGenerated: PeriodKey | null,
  current: PeriodKey,
): PeriodKey[] {
  if (lastGenerated === null) return [current];
  const periods: PeriodKey[] = [];
  for (let key = current; key > lastGenerated && periods.length < MAX_BACKFILL;) {
    periods.unshift(key);
    key = shiftPeriod(key, -1);
  }
  return periods;
}

/** One expense per active item per period. Fixed → confirmed amount; varies → 0, needs_amount. */
export function planRecurring(
  items: TemplateItem[],
  periods: PeriodKey[],
  monthStartDay: number,
): PlannedExpense[] {
  return periods.flatMap((period) => {
    const spentAt = periodRange(period, monthStartDay).start;
    return items
      .filter((item) => item.active)
      .map((item) => ({
        recurringId: item.id,
        recurringMonth: period,
        categoryId: item.categoryId,
        note: item.name,
        amountMinor: item.defaultAmountMinor ?? 0,
        status: item.defaultAmountMinor === null ? 'needs_amount' : 'confirmed',
        spentAt,
      }));
  });
}
