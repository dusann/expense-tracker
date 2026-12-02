// Which dates an export covers, its label and its file name (§6).
import { currentLocale, languageOf, translate } from '../i18n';
import {
  type PeriodKey,
  type PeriodRange,
  formatPeriodLabel,
  parseLocalIso,
  periodKeyFor,
  periodRange,
  shiftPeriod,
  toLocalIso,
} from '../lib/dates';

export type ExportPeriod =
  | { kind: 'month' }
  /** Inclusive 'YYYY-MM-DD' days. */
  | { kind: 'range'; from: string; to: string }
  | { kind: 'all' };

export type ResolvedExport = {
  range: PeriodRange;
  label: string;
  fileName: string;
  /** Days covered (up to today), for "Average per day". */
  days: number;
  /** Periods for the Monthly sheet, oldest first. */
  months: PeriodKey[];
};

const day = (iso: string) => iso.slice(0, 10);
const nextDay = (d: string) => {
  const date = parseLocalIso(`${d}T00:00:00`);
  return toLocalIso(new Date(date.getFullYear(), date.getMonth(), date.getDate() + 1));
};
const daysBetween = (from: string, to: string) => {
  const a = parseLocalIso(`${from}T00:00:00`);
  const b = parseLocalIso(`${to}T00:00:00`);
  return (
    Math.round(
      (Date.UTC(b.getFullYear(), b.getMonth(), b.getDate()) -
        Date.UTC(a.getFullYear(), a.getMonth(), a.getDate())) /
        86_400_000,
    ) + 1
  );
};

function monthsBetween(from: PeriodKey, to: PeriodKey): PeriodKey[] {
  const months: PeriodKey[] = [];
  for (let key = from; key <= to; key = shiftPeriod(key, 1)) months.push(key);
  return months;
}

/** '1 Jan 2026 – 30 Nov 2026' */
export function formatDayRange(from: string, to: string, locale: string = currentLocale()): string {
  const f = new Intl.DateTimeFormat(locale, { day: 'numeric', month: 'short', year: 'numeric' });
  return `${f.format(parseLocalIso(`${from}T00:00:00`))} – ${f.format(parseLocalIso(`${to}T00:00:00`))}`;
}

/**
 * @param firstExpenseDay the oldest expense's day, for All time (today when there are none).
 * @param locale for the label (its language too); default: the current language.
 */
export function resolveExport(
  period: ExportPeriod,
  monthStartDay: number,
  now: Date,
  firstExpenseDay: string | null,
  locale: string = currentLocale(),
): ResolvedExport {
  const today = day(toLocalIso(now));
  if (period.kind === 'month') {
    const key = periodKeyFor(now, monthStartDay);
    const range = periodRange(key, monthStartDay);
    return {
      range,
      label: formatPeriodLabel(key, locale),
      fileName: `expenses_${key}.xlsx`,
      days: daysBetween(day(range.start), today),
      months: [key],
    };
  }
  let [from, to] =
    period.kind === 'range' ? [period.from, period.to] : [firstExpenseDay ?? today, today];
  if (from > to) [from, to] = [to, from];
  const last = to < today ? to : today;
  return {
    range: { start: `${from}T00:00:00`, end: nextDay(to) },
    label:
      period.kind === 'all'
        ? translate(languageOf(locale), 'exporting.allTimeLabel', {
            range: formatDayRange(from, to, locale),
          })
        : formatDayRange(from, to, locale),
    fileName: `expenses_${from}_${to}.xlsx`,
    days: Math.max(1, daysBetween(from, last)),
    months: monthsBetween(
      periodKeyFor(parseLocalIso(`${from}T00:00:00`), monthStartDay),
      periodKeyFor(parseLocalIso(`${to}T00:00:00`), monthStartDay),
    ),
  };
}
