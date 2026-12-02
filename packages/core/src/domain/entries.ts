// Entries list: rows grouped into day sections.
import type { DailyTotal, ExpenseRow } from '../db/repository';

export type DaySection = {
  /** 'YYYY-MM-DD' */
  day: string;
  /** Confirmed total for the whole day (from SQL, so correct even if the day is only partly loaded). */
  totalMinor: number;
  data: ExpenseRow[];
};

/** Groups newest-first rows into day sections, keeping order. */
export function groupByDay(rows: ExpenseRow[], dailyTotals: DailyTotal[]): DaySection[] {
  const totals = new Map(dailyTotals.map((d) => [d.day, d.totalMinor]));
  const sections: DaySection[] = [];
  for (const row of rows) {
    const day = row.spentAt.slice(0, 10);
    const last = sections[sections.length - 1];
    if (last?.day === day) last.data.push(row);
    else sections.push({ day, totalMinor: totals.get(day) ?? 0, data: [row] });
  }
  return sections;
}
