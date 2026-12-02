// Pure helpers for summaries built on repository totals.
import type { DailyTotal } from '../db/repository';
import {
  type PeriodKey,
  type PeriodRange,
  parseLocalIso,
  periodRange,
  shiftPeriod,
  toLocalIso,
} from '../lib/dates';

export type ComparisonRanges = {
  current: PeriodRange;
  previous: PeriodRange;
  previousKey: PeriodKey;
  /** True when `key` is the running period, so both ranges stop at the same point ("so far"). */
  partial: boolean;
};

/**
 * Ranges for "x% less than October so far": the running period up to now vs. the previous period
 * up to the same elapsed time. Past periods compare in full.
 */
export function comparisonRanges(
  key: PeriodKey,
  monthStartDay: number,
  now: Date,
): ComparisonRanges {
  const current = periodRange(key, monthStartDay);
  const previousKey = shiftPeriod(key, -1);
  const previous = periodRange(previousKey, monthStartDay);
  const nowIso = toLocalIso(now);
  if (nowIso < current.start || nowIso >= current.end) {
    return { current, previous, previousKey, partial: false };
  }

  const cut = new Date(now.getTime() + 1000); // include expenses at the current second
  // Same number of calendar days plus the same wall-clock time — not elapsed ms, which DST skews.
  const start = parseLocalIso(current.start);
  const days = Math.round(
    (Date.UTC(cut.getFullYear(), cut.getMonth(), cut.getDate()) -
      Date.UTC(start.getFullYear(), start.getMonth(), start.getDate())) /
      86_400_000,
  );
  const prevStart = parseLocalIso(previous.start);
  const previousCut = toLocalIso(
    new Date(
      prevStart.getFullYear(),
      prevStart.getMonth(),
      prevStart.getDate() + days,
      cut.getHours(),
      cut.getMinutes(),
      cut.getSeconds(),
    ),
  );
  return {
    current: { start: current.start, end: toLocalIso(cut) },
    previous: {
      start: previous.start,
      end: previousCut < previous.end ? previousCut : previous.end,
    },
    previousKey,
    partial: true,
  };
}

/** Whole-percent change, or null when there is nothing to compare against. */
export function percentChange(current: number, previous: number): number | null {
  if (previous <= 0) return null;
  return Math.round(((current - previous) / previous) * 100);
}

/**
 * Whole percentages that always add up to 100 (largest remainder), e.g. for the Dashboard group
 * list. All zeros when the total is 0.
 */
export function percentShares(values: number[]): number[] {
  const total = values.reduce((sum, v) => sum + v, 0);
  if (total <= 0) return values.map(() => 0);
  const exact = values.map((v) => (v / total) * 100);
  const shares = exact.map(Math.floor);
  let missing = 100 - shares.reduce((sum, v) => sum + v, 0);
  const byRemainder = exact
    .map((v, i) => ({ i, remainder: v - Math.floor(v) }))
    .sort((a, b) => b.remainder - a.remainder);
  for (const { i } of byRemainder) {
    if (missing <= 0) break;
    shares[i]! += 1;
    missing -= 1;
  }
  return shares;
}

export type DayBar = { day: string; totalMinor: number; isToday: boolean };

const dayKey = (d: Date) => toLocalIso(d).slice(0, 10);

/**
 * One bar per calendar day of the period, up to today for the running period (F4 daily spending).
 * Days without spending are 0.
 */
export function dailySeries(range: PeriodRange, totals: DailyTotal[], now: Date): DayBar[] {
  const byDay = new Map(totals.map((t) => [t.day, t.totalMinor]));
  const start = parseLocalIso(range.start);
  const today = dayKey(now);
  const bars: DayBar[] = [];
  for (let i = 0; ; i++) {
    const date = new Date(start.getFullYear(), start.getMonth(), start.getDate() + i);
    const iso = toLocalIso(date);
    if (iso >= range.end) break;
    const day = iso.slice(0, 10);
    if (day > today) break;
    bars.push({ day, totalMinor: byDay.get(day) ?? 0, isToday: day === today });
  }
  return bars;
}

/** The `count` period keys ending with `lastKey`, oldest first. */
export function lastPeriods(lastKey: PeriodKey, count: number): PeriodKey[] {
  return Array.from({ length: count }, (_, i) => shiftPeriod(lastKey, i - count + 1));
}

/**
 * F7 history months, oldest first, ending at the running month: January to now for 'year', or from
 * the first month with an expense for 'all' (just the running month when there is none yet).
 */
export function historyPeriods(
  range: 'year' | 'all',
  currentKey: PeriodKey,
  firstKey: PeriodKey | null,
): PeriodKey[] {
  const start =
    range === 'year'
      ? `${currentKey.slice(0, 4)}-01`
      : firstKey !== null && firstKey < currentKey
        ? firstKey
        : currentKey;
  const count =
    (Number(currentKey.slice(0, 4)) - Number(start.slice(0, 4))) * 12 +
    Number(currentKey.slice(5, 7)) -
    Number(start.slice(5, 7)) +
    1;
  return lastPeriods(currentKey, count);
}

export type MonthTotal = { key: PeriodKey; totalMinor: number };

/**
 * F7 monthly average over the window: completed months from the first month with data (the running
 * month is excluded so a half-finished month doesn't drag it down). Falls back to the running month
 * when nothing is complete yet; null when there is no data at all.
 */
export function monthlyAverage(months: MonthTotal[], currentKey: PeriodKey): number | null {
  const first = months.findIndex((m) => m.totalMinor > 0);
  if (first === -1) return null;
  const counted = months.slice(first).filter((m) => m.key < currentKey);
  const pool = counted.length > 0 ? counted : months.filter((m) => m.key === currentKey);
  if (pool.length === 0) return null;
  return Math.round(pool.reduce((sum, m) => sum + m.totalMinor, 0) / pool.length);
}
