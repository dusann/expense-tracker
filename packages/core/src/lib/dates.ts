// All month grouping goes through this file. A period 'YYYY-MM' runs from day N of that month (00:00)
// to day N of the next month (exclusive), where N is the month_start_day setting (1–28).
// Date-times are stored as local ISO strings without a timezone ('2026-11-30T14:32:00'), so
// fixed-width string comparison orders them correctly.
import { currentLocale, languageOf, translate } from '../i18n';

export type PeriodKey = string;

export type PeriodRange = {
  /** Inclusive local ISO date-time. */
  start: string;
  /** Exclusive local ISO date-time. */
  end: string;
};

const pad = (n: number, width = 2) => String(n).padStart(width, '0');

/** '2026-11-30T14:32:00' in the device's local time. */
export function toLocalIso(date: Date): string {
  return (
    `${pad(date.getFullYear(), 4)}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}` +
    `T${pad(date.getHours())}:${pad(date.getMinutes())}:${pad(date.getSeconds())}`
  );
}

const LOCAL_ISO = /^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2}):(\d{2})$/;

export function parseLocalIso(iso: string): Date {
  const m = LOCAL_ISO.exec(iso);
  if (!m) throw new Error(`Not a local ISO date-time: ${iso}`);
  const [, y, mo, d, h, mi, s] = m.map(Number) as number[];
  return new Date(y!, mo! - 1, d, h, mi, s);
}

export function assertMonthStartDay(day: number): void {
  if (!Number.isInteger(day) || day < 1 || day > 28) {
    throw new Error(`month_start_day must be an integer 1–28, got ${day}`);
  }
}

const keyOf = (year: number, monthIndex: number): PeriodKey => {
  const d = new Date(year, monthIndex, 1);
  return `${pad(d.getFullYear(), 4)}-${pad(d.getMonth() + 1)}`;
};

const PERIOD_KEY = /^(\d{4})-(0[1-9]|1[0-2])$/;

function parseKey(key: PeriodKey): { year: number; monthIndex: number } {
  const m = PERIOD_KEY.exec(key);
  if (!m) throw new Error(`Not a period key (YYYY-MM): ${key}`);
  return { year: Number(m[1]), monthIndex: Number(m[2]) - 1 };
}

/** The period a moment falls in. */
export function periodKeyFor(date: Date, monthStartDay: number): PeriodKey {
  assertMonthStartDay(monthStartDay);
  const monthIndex = date.getDate() >= monthStartDay ? date.getMonth() : date.getMonth() - 1;
  return keyOf(date.getFullYear(), monthIndex);
}

export function periodRange(key: PeriodKey, monthStartDay: number): PeriodRange {
  assertMonthStartDay(monthStartDay);
  const { year, monthIndex } = parseKey(key);
  return {
    start: toLocalIso(new Date(year, monthIndex, monthStartDay)),
    end: toLocalIso(new Date(year, monthIndex + 1, monthStartDay)),
  };
}

/** Moves a period key by whole months (negative = earlier). */
export function shiftPeriod(key: PeriodKey, delta: number): PeriodKey {
  const { year, monthIndex } = parseKey(key);
  return keyOf(year, monthIndex + delta);
}

// ---------- Display labels (the current language's locale by default) ----------

const monthStart = (key: PeriodKey) => {
  const { year, monthIndex } = parseKey(key);
  return new Date(year, monthIndex, 1);
};

/** 'November 2026' */
export function formatPeriodLabel(key: PeriodKey, locale: string = currentLocale()): string {
  return new Intl.DateTimeFormat(locale, { month: 'long', year: 'numeric' }).format(
    monthStart(key),
  );
}

/** 'October' */
export function formatMonthName(key: PeriodKey, locale: string = currentLocale()): string {
  return new Intl.DateTimeFormat(locale, { month: 'long' }).format(monthStart(key));
}

const sameDay = (a: Date, b: Date) =>
  a.getFullYear() === b.getFullYear() &&
  a.getMonth() === b.getMonth() &&
  a.getDate() === b.getDate();

/**
 * Relative label for a moment: 'Today, 14:32', 'Yesterday', '28 Nov', '28 Nov 2025'.
 * `withTime: 'always'` also adds the time to past days ('Yesterday, 09:00') — for the date field.
 */
export function formatWhen(
  iso: string,
  now: Date,
  {
    withTime = 'today',
    locale = currentLocale(),
  }: { withTime?: 'today' | 'always'; locale?: string } = {},
): string {
  const date = parseLocalIso(iso);
  const time = formatTime(iso, locale);
  const yesterday = new Date(now.getFullYear(), now.getMonth(), now.getDate() - 1);

  let day: string;
  if (sameDay(date, now)) return translate(languageOf(locale), 'common.todayAt', { time });
  if (sameDay(date, yesterday)) day = translate(languageOf(locale), 'common.yesterday');
  else {
    day = new Intl.DateTimeFormat(locale, {
      day: 'numeric',
      month: 'short',
      ...(date.getFullYear() !== now.getFullYear() && { year: 'numeric' }),
    }).format(date);
  }
  return withTime === 'always' ? `${day}, ${time}` : day;
}

/** Every expense ever: for all-time lists (Entries). */
export const ALL_TIME: PeriodRange = { start: '0000-01-01T00:00:00', end: '9999-12-31T23:59:59' };

/** '14:32' (or '2:32 PM'). */
export function formatTime(iso: string, locale: string = currentLocale()): string {
  return new Intl.DateTimeFormat(locale, { timeStyle: 'short' }).format(parseLocalIso(iso));
}

/** Day section title for 'YYYY-MM-DD': 'Today', 'Yesterday', 'Sat, 28 Nov', 'Wed, 31 Dec 2025'. */
export function formatDayHeader(day: string, now: Date, locale: string = currentLocale()): string {
  const date = parseLocalIso(`${day}T00:00:00`);
  const yesterday = new Date(now.getFullYear(), now.getMonth(), now.getDate() - 1);
  if (sameDay(date, now)) return translate(languageOf(locale), 'common.today');
  if (sameDay(date, yesterday)) return translate(languageOf(locale), 'common.yesterday');
  return new Intl.DateTimeFormat(locale, {
    weekday: 'short',
    day: 'numeric',
    month: 'short',
    ...(date.getFullYear() !== now.getFullYear() && { year: 'numeric' }),
  }).format(date);
}

/** 'Nov 1' (or '1 Nov') for a 'YYYY-MM-DD' day — chart axis labels. */
export function formatShortDate(day: string, locale: string = currentLocale()): string {
  return new Intl.DateTimeFormat(locale, { day: 'numeric', month: 'short' }).format(
    parseLocalIso(`${day}T00:00:00`),
  );
}

/** 'N' for November — 12-month chart labels. */
export function formatMonthLetter(key: PeriodKey, locale: string = currentLocale()): string {
  return new Intl.DateTimeFormat(locale, { month: 'narrow' }).format(monthStart(key));
}

/** 'Nov 2026' — first and last label under a long (all-time) chart. */
export function formatShortPeriod(key: PeriodKey, locale: string = currentLocale()): string {
  return new Intl.DateTimeFormat(locale, { month: 'short', year: 'numeric' }).format(
    monthStart(key),
  );
}

/** '1st', '2nd', '25th' (Serbian: '1.') — for "Added automatically on the 1st of every month". */
export function ordinal(n: number, locale: string = currentLocale()): string {
  if (languageOf(locale) === 'sr') return `${n}.`;
  const tens = n % 100;
  if (tens >= 11 && tens <= 13) return `${n}th`;
  return `${n}${['th', 'st', 'nd', 'rd'][n % 10] ?? 'th'}`;
}

/** '1 December' (or 'December 1') for a local ISO date-time. */
export function formatDayMonth(iso: string, locale: string = currentLocale()): string {
  return new Intl.DateTimeFormat(locale, { day: 'numeric', month: 'long' }).format(
    parseLocalIso(iso),
  );
}

/** '10 Jul – 14 Jul 2026' style span for trips (year shown once, or on both if they differ). */
export function formatSpan(
  fromIso: string,
  toIso: string,
  locale: string = currentLocale(),
): string {
  const from = parseLocalIso(fromIso);
  const to = parseLocalIso(toIso);
  const sameYear = from.getFullYear() === to.getFullYear();
  const short = new Intl.DateTimeFormat(locale, { day: 'numeric', month: 'short' });
  const long = new Intl.DateTimeFormat(locale, { day: 'numeric', month: 'short', year: 'numeric' });
  if (sameDay(from, to)) return long.format(from);
  return `${sameYear ? short.format(from) : long.format(from)} – ${long.format(to)}`;
}
