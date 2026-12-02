// F6 / §6 Excel export as a pure description of the workbook: three sheets of cells where every
// total is a live formula over the Entries sheet (with a precomputed value, so previewers that
// don't recalculate still show numbers). `xlsx.ts` turns this into a file.
import { type Language, type MessageKey, translate, type TranslateParams } from '../i18n';
import type { PeriodKey } from '../lib/dates';
import { parseLocalIso } from '../lib/dates';

export type CellStyle = 'title' | 'header' | 'label' | 'bold' | 'indent' | 'sum';

export type Cell = {
  /** Displayed / cached value. Numbers are currency units, Excel serial dates or fractions. */
  v: string | number | null;
  /** Formula without the leading '='. */
  f?: string;
  /** Number format. */
  z?: string;
  s?: CellStyle;
};

export type SheetSpec = {
  /** In the workbook's language: 'Summary', 'Monthly', 'Entries' in English. */
  name: string;
  rows: (Cell | null)[][];
  /** Column widths in characters. */
  widths: number[];
  /** Freeze the first row. */
  freezeHeader: boolean;
  /** AutoFilter range, e.g. 'A1:G120'. */
  autoFilter?: string;
};

export type WorkbookSpec = { sheets: [SheetSpec, SheetSpec, SheetSpec] };

export type ExportEntry = {
  /** Local ISO date-time. */
  spentAt: string;
  amountMinor: number;
  group: string;
  /** Subcategory name, '' when the expense is filed under the group itself. */
  category: string;
  note: string;
  month: PeriodKey;
  /** F9 trip name, '' when not on a trip. */
  trip: string;
};

export type ExportGroup = {
  name: string;
  /** Planned (recurring template) amount for the whole period, if the group has template items. */
  plannedMinor?: number;
  /** Planned amount per subcategory. */
  plannedBySubcategory?: Record<string, number>;
};

export type ExportInput = {
  /** Language of the workbook's own text (sheet names, labels, headers). Default English. */
  language?: Language;
  periodLabel: string;
  exportedAt: Date;
  currency: string;
  /** Days in the period (up to today for the running month): for "Average per day". */
  days: number;
  /** Monthly rows, oldest first. */
  months: PeriodKey[];
  /** Groups to show, in any order (sorted by amount here); add groups that only have plans. */
  groups: ExportGroup[];
  /** Confirmed expenses, oldest first. */
  entries: ExportEntry[];
};

export const FORMAT = {
  amount: '#,##0.00',
  date: 'yyyy-mm-dd',
  time: 'hh:mm',
  percent: '0.0%',
  count: '0',
} as const;

const toUnits = (minor: number) => minor / 100;

/** Column letter for a 0-based index: 0 → A, 26 → AA. */
export function col(index: number): string {
  let n = index + 1;
  let s = '';
  while (n > 0) {
    const m = (n - 1) % 26;
    s = String.fromCharCode(65 + m) + s;
    n = Math.floor((n - 1) / 26);
  }
  return s;
}

const quote = (text: string) => `"${text.replace(/"/g, '""')}"`;

/** A sheet name as formulas reference it: quoted unless it's a plain word ('Po mesecima'!A1). */
const sheetRef = (name: string) =>
  /^[A-Za-z_][A-Za-z0-9_]*$/.test(name) ? name : `'${name.replace(/'/g, "''")}'`;

/** Excel serial date (days since 1899-12-30) for a local date-time, ignoring time zones. */
export function excelDate(iso: string): number {
  const d = parseLocalIso(iso);
  const days =
    (Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) - Date.UTC(1899, 11, 30)) / 86_400_000;
  return days + (d.getHours() * 3600 + d.getMinutes() * 60 + d.getSeconds()) / 86_400;
}

const text = (v: string, s?: CellStyle): Cell => ({ v, s });
const num = (v: number, z: string, s?: CellStyle): Cell => ({ v, z, s });
const formula = (f: string, v: number | string, z?: string, s?: CellStyle): Cell => ({
  f,
  v,
  z,
  s,
});

type GroupRow = {
  name: string;
  totalMinor: number;
  count: number;
  plannedMinor?: number;
  subs: { name: string; totalMinor: number; count: number; plannedMinor?: number }[];
};

/** Groups with their subcategories and totals, sorted by amount (largest first). */
function summarize(input: ExportInput): GroupRow[] {
  const groups = new Map<string, GroupRow>();
  const ensure = (name: string) => {
    let g = groups.get(name);
    if (!g) {
      g = { name, totalMinor: 0, count: 0, subs: [] };
      groups.set(name, g);
    }
    return g;
  };
  const ensureSub = (g: GroupRow, name: string) => {
    let sub = g.subs.find((s) => s.name === name);
    if (!sub) {
      sub = { name, totalMinor: 0, count: 0 };
      g.subs.push(sub);
    }
    return sub;
  };
  for (const e of input.entries) {
    const g = ensure(e.group);
    g.totalMinor += e.amountMinor;
    g.count += 1;
    if (e.category) {
      const sub = ensureSub(g, e.category);
      sub.totalMinor += e.amountMinor;
      sub.count += 1;
    }
  }
  for (const plan of input.groups) {
    if (!plan.plannedMinor && !groups.has(plan.name)) continue;
    const g = ensure(plan.name);
    g.plannedMinor = plan.plannedMinor;
    for (const [name, planned] of Object.entries(plan.plannedBySubcategory ?? {})) {
      if (planned > 0 || g.subs.some((s) => s.name === name))
        ensureSub(g, name).plannedMinor = planned;
    }
  }
  const sorted = [...groups.values()].sort(
    (a, b) => b.totalMinor - a.totalMinor || a.name.localeCompare(b.name),
  );
  for (const g of sorted)
    g.subs.sort((a, b) => b.totalMinor - a.totalMinor || a.name.localeCompare(b.name));
  return sorted;
}

export function buildWorkbook(input: ExportInput): WorkbookSpec {
  const language = input.language ?? 'en';
  const tr = (key: MessageKey, params?: TranslateParams) => translate(language, key, params);
  const names = {
    summary: tr('exporting.sheet.summary'),
    monthly: tr('exporting.sheet.monthly'),
    entries: tr('exporting.sheet.entries'),
  };
  const n = input.entries.length;
  const last = Math.max(2, n + 1); // last data row on Entries (row 2 even when empty)
  const entriesRef = sheetRef(names.entries);
  const range = (c: string) => `${entriesRef}!$${c}$2:$${c}$${last}`;
  const AMOUNT = range('C');
  const GROUP = range('D');
  const CATEGORY = range('E');
  const MONTH = range('G');
  const TRIP = range('H');
  const amountHeader = tr('exporting.wb.amount', { currency: input.currency });
  const totalMinor = input.entries.reduce((sum, e) => sum + e.amountMinor, 0);
  const groups = summarize(input);

  // ---------- Entries ----------
  const entryRows: (Cell | null)[][] = [
    [
      tr('exporting.wb.date'),
      tr('exporting.wb.time'),
      amountHeader,
      tr('exporting.wb.category'),
      tr('exporting.wb.subcategory'),
      tr('exporting.wb.note'),
      tr('exporting.wb.month'),
      tr('exporting.wb.trip'),
    ].map((h) => text(h, 'header')),
    ...input.entries.map((e) => {
      const serial = excelDate(e.spentAt);
      return [
        num(Math.floor(serial), FORMAT.date),
        num(serial - Math.floor(serial), FORMAT.time),
        num(toUnits(e.amountMinor), FORMAT.amount),
        text(e.group),
        text(e.category),
        text(e.note),
        text(e.month),
        text(e.trip),
      ];
    }),
  ];
  if (n === 0) entryRows.push([]);
  entryRows.push([]);
  // SUBTOTAL(109, …) sums only visible rows, so the total follows the AutoFilter.
  entryRows.push([
    text(tr('exporting.wb.total'), 'sum'),
    null,
    formula(`SUBTOTAL(109,C2:C${last})`, toUnits(totalMinor), FORMAT.amount, 'sum'),
  ]);

  // ---------- Summary ----------
  const tableHeaderRow = 12; // 1-based row of the group table header
  const firstGroupRow = tableHeaderRow + 1;
  const tableRows: (Cell | null)[][] = [];
  const groupRowNumbers: number[] = [];
  const sumRow = firstGroupRow + groups.reduce((rows, g) => rows + 1 + g.subs.length, 0);
  const pct = (row: number, valueMinor: number) =>
    formula(
      `IF($B$${sumRow}=0,0,B${row}/$B$${sumRow})`,
      totalMinor === 0 ? 0 : valueMinor / totalMinor,
      FORMAT.percent,
    );
  const planned = (
    row: number,
    plannedMinor: number | undefined,
    actualMinor: number,
    s?: CellStyle,
  ) =>
    plannedMinor === undefined
      ? [null, null]
      : [
          num(toUnits(plannedMinor), FORMAT.amount, s),
          formula(`B${row}-E${row}`, toUnits(actualMinor - plannedMinor), FORMAT.amount, s),
        ];

  let row = firstGroupRow;
  for (const g of groups) {
    groupRowNumbers.push(row);
    tableRows.push([
      text(g.name, 'bold'),
      formula(`SUMIFS(${AMOUNT},${GROUP},$A${row})`, toUnits(g.totalMinor), FORMAT.amount, 'bold'),
      pct(row, g.totalMinor),
      formula(`COUNTIFS(${GROUP},$A${row})`, g.count, FORMAT.count),
      ...planned(row, g.plannedMinor, g.totalMinor),
    ]);
    row += 1;
    for (const sub of g.subs) {
      tableRows.push([
        text(sub.name, 'indent'),
        formula(
          `SUMIFS(${AMOUNT},${GROUP},${quote(g.name)},${CATEGORY},$A${row})`,
          toUnits(sub.totalMinor),
          FORMAT.amount,
        ),
        pct(row, sub.totalMinor),
        formula(
          `COUNTIFS(${GROUP},${quote(g.name)},${CATEGORY},$A${row})`,
          sub.count,
          FORMAT.count,
        ),
        ...planned(row, sub.plannedMinor, sub.totalMinor),
      ]);
      row += 1;
    }
  }
  const groupRange = (c: string) =>
    `${c}${firstGroupRow}:${c}${Math.max(firstGroupRow, sumRow - 1)}`;
  const top = groups[0];

  /** F9: one row per trip in the period, below the group table (blank row + header first). */
  function tripRows(): (Cell | null)[][] {
    const names = [...new Set(input.entries.map((e) => e.trip).filter(Boolean))];
    if (names.length === 0) return [];
    const header = sumRow + 2;
    return [
      [],
      [
        tr('exporting.wb.trip'),
        amountHeader,
        tr('exporting.wb.percentOfTotal'),
        tr('exporting.wb.entries'),
      ].map((h) => text(h, 'header')),
      ...names.map((name, i) => {
        const r = header + 1 + i;
        const trip = input.entries.filter((e) => e.trip === name);
        const tripMinor = trip.reduce((sum, e) => sum + e.amountMinor, 0);
        return [
          text(name, 'bold'),
          formula(`SUMIFS(${AMOUNT},${TRIP},$A${r})`, toUnits(tripMinor), FORMAT.amount),
          pct(r, tripMinor),
          formula(`COUNTIFS(${TRIP},$A${r})`, trip.length, FORMAT.count),
        ];
      }),
    ];
  }

  const summaryRows: (Cell | null)[][] = [
    [text(tr('exporting.wb.title'), 'title')],
    [text(tr('exporting.wb.period'), 'label'), text(input.periodLabel)],
    [
      text(tr('exporting.wb.exported'), 'label'),
      num(Math.floor(excelDate(toIsoDate(input.exportedAt))), FORMAT.date),
    ],
    [text(tr('exporting.wb.currency'), 'label'), text(input.currency)],
    [],
    [
      text(tr('exporting.wb.totalSpent'), 'label'),
      formula(`B${sumRow}`, toUnits(totalMinor), FORMAT.amount, 'bold'),
    ],
    [text(tr('exporting.wb.entries'), 'label'), formula(`COUNT(${AMOUNT})`, n, FORMAT.count)],
    [
      text(tr('exporting.wb.averagePerDay'), 'label'),
      formula(
        `B6/${Math.max(1, input.days)}`,
        toUnits(totalMinor) / Math.max(1, input.days),
        FORMAT.amount,
      ),
    ],
    [
      text(tr('exporting.wb.largestExpense'), 'label'),
      formula(
        `MAX(${AMOUNT})`,
        toUnits(input.entries.reduce((max, e) => Math.max(max, e.amountMinor), 0)),
        FORMAT.amount,
      ),
    ],
    [
      text(tr('exporting.wb.topCategory'), 'label'),
      top && top.totalMinor > 0
        ? formula(
            `INDEX(${groupRange('A')},MATCH(MAX(${groupRange('B')}),${groupRange('B')},0))`,
            top.name,
          )
        : text('—'),
    ],
    [],
    [
      tr('exporting.wb.category'),
      amountHeader,
      tr('exporting.wb.percentOfTotal'),
      tr('exporting.wb.entries'),
      tr('exporting.wb.planned', { currency: input.currency }),
      tr('exporting.wb.difference'),
    ].map((h) => text(h, 'header')),
    ...tableRows,
    [
      text(tr('exporting.wb.sum'), 'sum'),
      formula(`SUM(${AMOUNT})`, toUnits(totalMinor), FORMAT.amount, 'sum'),
      formula(
        `IF(B${sumRow}=0,0,B${sumRow}/B${sumRow})`,
        totalMinor === 0 ? 0 : 1,
        FORMAT.percent,
        'sum',
      ),
      formula(`COUNT(${AMOUNT})`, n, FORMAT.count, 'sum'),
    ],
    ...tripRows(),
  ];

  // ---------- Monthly ----------
  const m = input.months.length;
  const totalCol = col(groups.length + 1);
  const lastMonthRow = Math.max(2, m + 1);
  const monthlyRows: (Cell | null)[][] = [
    [
      text(tr('exporting.wb.month'), 'header'),
      ...groups.map((g) => text(g.name, 'header')),
      text(tr('exporting.wb.total'), 'header'),
    ],
    ...input.months.map((month, i) => {
      const r = i + 2;
      const monthTotal = input.entries
        .filter((e) => e.month === month)
        .reduce((sum, e) => sum + e.amountMinor, 0);
      return [
        text(month),
        ...groups.map((g, gi) =>
          formula(
            `SUMIFS(${AMOUNT},${MONTH},$A${r},${GROUP},${col(gi + 1)}$1)`,
            toUnits(
              input.entries
                .filter((e) => e.month === month && e.group === g.name)
                .reduce((sum, e) => sum + e.amountMinor, 0),
            ),
            FORMAT.amount,
          ),
        ),
        formula(`SUM(B${r}:${col(groups.length)}${r})`, toUnits(monthTotal), FORMAT.amount, 'bold'),
      ];
    }),
    [
      text(tr('exporting.wb.total'), 'sum'),
      ...groups.map((g, gi) =>
        formula(
          `SUM(${col(gi + 1)}2:${col(gi + 1)}${lastMonthRow})`,
          toUnits(
            input.entries
              .filter((e) => input.months.includes(e.month) && e.group === g.name)
              .reduce((s, e) => s + e.amountMinor, 0),
          ),
          FORMAT.amount,
          'sum',
        ),
      ),
      formula(
        `SUM(${totalCol}2:${totalCol}${lastMonthRow})`,
        toUnits(
          input.entries
            .filter((e) => input.months.includes(e.month))
            .reduce((s, e) => s + e.amountMinor, 0),
        ),
        FORMAT.amount,
        'sum',
      ),
    ],
  ];
  if (m === 0) monthlyRows.splice(1, 0, []);

  return {
    sheets: [
      {
        name: names.summary,
        rows: summaryRows,
        widths: fitWidths(summaryRows, [18, 14, 11, 9, 14, 12]),
        freezeHeader: false,
      },
      {
        name: names.monthly,
        rows: monthlyRows,
        widths: fitWidths(monthlyRows, [10]),
        freezeHeader: true,
      },
      {
        name: names.entries,
        rows: entryRows,
        widths: fitWidths(entryRows, [11, 7, 13, 12, 12, 16, 9, 12]),
        freezeHeader: true,
        autoFilter: `A1:H${last}`,
      },
    ],
  };
}

const pad = (v: number) => String(v).padStart(2, '0');
const toIsoDate = (d: Date) =>
  `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T00:00:00`;

/** Column widths: the longest text (or formatted number) per column, within limits. */
function fitWidths(rows: (Cell | null)[][], minimums: number[]): number[] {
  const widths = [...minimums];
  for (const r of rows) {
    r.forEach((cell, i) => {
      if (!cell || cell.v === null) return;
      const length =
        typeof cell.v === 'number'
          ? Math.round(Math.abs(cell.v)).toLocaleString('en-US').length + 4
          : cell.v.length;
      const indent = cell.s === 'indent' ? 3 : 0;
      widths[i] = Math.min(48, Math.max(widths[i] ?? 8, length + indent + 2));
    });
  }
  return widths;
}
