import {
  buildWorkbook,
  type Cell,
  col,
  excelDate,
  type ExportInput,
  type WorkbookSpec,
} from '../workbook';

// ---------- A tiny evaluator for the formula subset the builder uses ----------

type Value = string | number | null;
type Sheets = Map<string, Map<string, Cell>>;

function index(spec: WorkbookSpec): Sheets {
  const sheets: Sheets = new Map();
  for (const sheet of spec.sheets) {
    const cells = new Map<string, Cell>();
    sheet.rows.forEach((row, r) =>
      row.forEach((cell, c) => cell && cells.set(`${col(c)}${r + 1}`, cell)),
    );
    sheets.set(sheet.name, cells);
  }
  return sheets;
}

const colIndex = (letters: string) =>
  [...letters].reduce((n, ch) => n * 26 + ch.charCodeAt(0) - 64, 0) - 1;

function evaluate(sheets: Sheets, sheet: string, addr: string, depth = 0): Value {
  if (depth > 50) throw new Error('cycle');
  const cell = sheets.get(sheet)?.get(addr);
  if (!cell) return null;
  if (!cell.f) return cell.v;
  const tokens = cell.f.match(
    /"(?:[^"]|"")*"|[A-Za-z]+!\$?[A-Z]+\$?\d+(?::\$?[A-Z]+\$?\d+)?|\$?[A-Z]+\$?\d+(?::\$?[A-Z]+\$?\d+)?|[A-Z]+(?=\()|\d+(?:\.\d+)?|[(),+\-*/=]/g,
  )!;
  let i = 0;
  const peek = () => tokens[i];
  const next = () => tokens[i++]!;

  const ref = (token: string): Value[] => {
    const [sheetPart, area] = token.includes('!') ? token.split('!') : [sheet, token];
    const [from, to = from] = area!.replace(/\$/g, '').split(':');
    const [, c1, r1] = /([A-Z]+)(\d+)/.exec(from!)!;
    const [, c2, r2] = /([A-Z]+)(\d+)/.exec(to!)!;
    const out: Value[] = [];
    for (let c = colIndex(c1!); c <= colIndex(c2!); c++) {
      for (let r = Number(r1); r <= Number(r2); r++) {
        out.push(evaluate(sheets, sheetPart!, `${col(c)}${r}`, depth + 1));
      }
    }
    return out;
  };

  const nums = (values: Value[]) => values.filter((v): v is number => typeof v === 'number');
  const same = (a: Value, b: Value) => String(a ?? '') === String(b ?? '');

  const call = (name: string, args: (Value | Value[])[]): Value => {
    const flat = (a: Value | Value[]) => (Array.isArray(a) ? a : [a]);
    const matches = (pairs: (Value | Value[])[]) => {
      const ranges = pairs.filter((_, k) => k % 2 === 0) as Value[][];
      const criteria = pairs.filter((_, k) => k % 2 === 1) as Value[];
      return ranges[0]!.map((_, row) => ranges.every((r, k) => same(r[row]!, criteria[k]!)));
    };
    switch (name) {
      case 'SUM':
        return nums(args.flatMap(flat)).reduce((a, b) => a + b, 0);
      case 'SUBTOTAL':
        return nums(flat(args[1]!)).reduce((a, b) => a + b, 0);
      case 'COUNT':
        return nums(args.flatMap(flat)).length;
      case 'MAX':
        return Math.max(0, ...nums(args.flatMap(flat)));
      case 'IF':
        return args[0] ? (args[1] as Value) : (args[2] as Value);
      case 'SUMIFS': {
        const hit = matches(args.slice(1));
        return (args[0] as Value[]).reduce<number>(
          (sum, v, row) => sum + (hit[row] && typeof v === 'number' ? v : 0),
          0,
        );
      }
      case 'COUNTIFS':
        return matches(args).filter(Boolean).length;
      case 'MATCH':
        return (args[1] as Value[]).findIndex((v) => same(v, args[0] as Value)) + 1;
      case 'INDEX':
        return (args[0] as Value[])[(args[1] as number) - 1] ?? null;
      default:
        throw new Error(`Unsupported function ${name}`);
    }
  };

  const primary = (): Value | Value[] => {
    const t = next();
    if (t === '(') {
      const v = expr();
      next(); // )
      return v;
    }
    if (t === '-') return -(primary() as number);
    if (/^"/.test(t)) return t.slice(1, -1).replace(/""/g, '"');
    if (/^\d/.test(t)) return Number(t);
    if (peek() === '(' && /^[A-Z]+$/.test(t)) {
      next();
      const args: (Value | Value[])[] = [];
      while (peek() !== ')') {
        args.push(expr());
        if (peek() === ',') next();
      }
      next();
      return call(t, args);
    }
    const values = ref(t);
    return t.includes(':') ? values : values[0]!;
  };
  const term = (): Value | Value[] => {
    let v = primary();
    while (peek() === '*' || peek() === '/') {
      const op = next();
      const r = primary() as number;
      v = op === '*' ? (v as number) * r : (v as number) / r;
    }
    return v;
  };
  const additive = (): Value | Value[] => {
    let v = term();
    while (peek() === '+' || peek() === '-') {
      const op = next();
      const r = term() as number;
      v = op === '+' ? Number(v ?? 0) + r : Number(v ?? 0) - r;
    }
    return v;
  };
  function expr(): Value | Value[] {
    const left = additive();
    if (peek() === '=') {
      next();
      return same(left as Value, additive() as Value) ? 1 : 0;
    }
    return left;
  }
  return expr() as Value;
}

/** Every formula cell, with what it evaluates to and its cached value. */
function formulaResults(spec: WorkbookSpec) {
  const sheets = index(spec);
  const out: { sheet: string; addr: string; f: string; value: Value; cached: Value }[] = [];
  for (const [name, cells] of sheets) {
    for (const [addr, cell] of cells) {
      if (cell.f)
        out.push({
          sheet: name,
          addr,
          f: cell.f,
          value: evaluate(sheets, name, addr),
          cached: cell.v,
        });
    }
  }
  return out;
}

// ---------- Fixture: a small November like the design ----------

const entry = (
  spentAt: string,
  rsd: number,
  group: string,
  category = '',
  note = '',
): ExportInput['entries'][number] => ({
  spentAt,
  amountMinor: Math.round(rsd * 100),
  group,
  category,
  note,
  month: spentAt.slice(0, 7),
  trip: '',
});

const input: ExportInput = {
  periodLabel: 'November 2026',
  exportedAt: new Date(2026, 10, 30, 18, 0),
  currency: 'RSD',
  days: 30,
  months: ['2026-11'],
  groups: [
    {
      name: 'Recurring Expenses',
      plannedMinor: 1_400_000,
      plannedBySubcategory: { Utilities: 600_000, Transport: 600_000, 'Bank fees': 200_000 },
    },
  ],
  entries: [
    entry('2026-11-01T00:00:00', 3000, 'Recurring Expenses', 'Utilities', 'Electricity'),
    entry('2026-11-01T00:00:00', 3000, 'Recurring Expenses', 'Utilities', 'Phone, internet & TV'),
    entry('2026-11-01T00:00:00', 6000, 'Recurring Expenses', 'Transport', 'Fuel'),
    entry('2026-11-01T00:00:00', 2000, 'Recurring Expenses', 'Bank fees', 'Bank fees'),
    entry('2026-11-20T19:20:00', 1870.5, 'Food/Home', '', 'Lidl'),
    entry('2026-11-29T09:15:00', 6800, 'Stuff/Gifts', '', 'Birthday "gift"'),
    entry('2026-11-30T12:10:00', 1150, 'Going Out', '', 'Lunch'),
    entry('2026-11-30T14:32:00', 2340, 'Food/Home', '', 'Maxi'),
    entry('2026-11-30T18:40:00', 380, 'Uncategorized'),
  ],
};

const sheet = (spec: WorkbookSpec, name: string) => spec.sheets.find((s) => s.name === name)!;
const valueAt = (spec: WorkbookSpec, name: string, addr: string) =>
  evaluate(index(spec), name, addr);

describe('buildWorkbook', () => {
  const spec = buildWorkbook(input);
  const TOTAL = 26540.5; // 14.000 recurring + 1.870,50 + 6.800 + 1.150 + 2.340 + 380

  it('evaluates every formula to its cached value', () => {
    const results = formulaResults(spec);
    expect(results.length).toBeGreaterThan(40);
    for (const r of results) {
      if (typeof r.cached === 'number') {
        expect({ at: `${r.sheet}!${r.addr} ${r.f}`, v: r.value }).toEqual({
          at: `${r.sheet}!${r.addr} ${r.f}`,
          v: expect.closeTo(r.cached, 6),
        });
      } else {
        expect([r.sheet, r.addr, r.value]).toEqual([r.sheet, r.addr, r.cached]);
      }
    }
  });

  it('references exactly the Entries data rows', () => {
    const ranges = formulaResults(spec).flatMap(
      (r) => r.f.match(/Entries!\$[A-Z]\$\d+:\$[A-Z]\$\d+/g) ?? [],
    );
    expect(ranges.length).toBeGreaterThan(20);
    expect(new Set(ranges.map((r) => r.replace(/[A-Z]\$/g, 'X$')))).toEqual(
      new Set(['Entries!$X$2:$X$10']),
    );
    expect(sheet(spec, 'Entries').autoFilter).toBe('A1:H10');
  });

  it('lays out Summary: KPIs, groups by amount with subcategories, Sum = 100%', () => {
    const rows = sheet(spec, 'Summary').rows;
    const labels = rows.slice(12).map((r) => [r[0]?.v, r[0]?.s]);
    expect(labels).toEqual([
      ['Recurring Expenses', 'bold'],
      ['Transport', 'indent'],
      ['Utilities', 'indent'],
      ['Bank fees', 'indent'],
      ['Stuff/Gifts', 'bold'],
      ['Food/Home', 'bold'],
      ['Going Out', 'bold'],
      ['Uncategorized', 'bold'],
      ['Sum', 'sum'],
    ]);
    expect(valueAt(spec, 'Summary', 'B21')).toBeCloseTo(TOTAL);
    expect(valueAt(spec, 'Summary', 'C21')).toBe(1);
    expect(valueAt(spec, 'Summary', 'D21')).toBe(9);
    expect(valueAt(spec, 'Summary', 'B6')).toBeCloseTo(TOTAL); // Total spent
    expect(valueAt(spec, 'Summary', 'B8')).toBeCloseTo(TOTAL / 30); // Average per day
    expect(valueAt(spec, 'Summary', 'B9')).toBe(6800); // Largest
    expect(valueAt(spec, 'Summary', 'B10')).toBe('Recurring Expenses'); // Top category
    // Group rows (not subcategories) add up to the Sum.
    const groupSum = [13, 17, 18, 19, 20]
      .map((r) => valueAt(spec, 'Summary', `B${r}`) as number)
      .reduce((a, b) => a + b, 0);
    expect(groupSum).toBeCloseTo(TOTAL);
    const pctSum = [13, 17, 18, 19, 20]
      .map((r) => valueAt(spec, 'Summary', `C${r}`) as number)
      .reduce((a, b) => a + b, 0);
    expect(pctSum).toBeCloseTo(1);
  });

  it('shows planned vs actual for the recurring group', () => {
    expect(valueAt(spec, 'Summary', 'E13')).toBe(14000);
    expect(valueAt(spec, 'Summary', 'F13')).toBe(0);
    expect(valueAt(spec, 'Summary', 'E14')).toBe(6000); // Transport
    expect(valueAt(spec, 'Summary', 'E17')).toBeNull(); // Stuff/Gifts has no plan
  });

  it('builds the Monthly matrix with row, column and grand totals', () => {
    const rows = sheet(spec, 'Monthly').rows;
    expect(rows[0]!.map((c) => c?.v)).toEqual([
      'Month',
      'Recurring Expenses',
      'Stuff/Gifts',
      'Food/Home',
      'Going Out',
      'Uncategorized',
      'Total',
    ]);
    expect(valueAt(spec, 'Monthly', 'G2')).toBeCloseTo(TOTAL);
    expect(valueAt(spec, 'Monthly', 'D3')).toBeCloseTo(4210.5); // Food/Home column total
    expect(valueAt(spec, 'Monthly', 'G3')).toBeCloseTo(TOTAL); // grand total
  });

  it('writes real Excel dates and times, and a filtered Total on Entries', () => {
    const rows = sheet(spec, 'Entries').rows;
    expect(rows[0]!.map((c) => c?.v)).toEqual([
      'Date',
      'Time',
      'Amount (RSD)',
      'Category',
      'Subcategory',
      'Note',
      'Month',
      'Trip',
    ]);
    expect(rows[8]![0]).toEqual({ v: 46356, z: 'yyyy-mm-dd' });
    expect(rows[8]![1]!.v).toBeCloseTo((14 * 60 + 32) / 1440);
    expect(rows.at(-1)![2]!.f).toBe('SUBTOTAL(109,C2:C10)');
    expect(sheet(spec, 'Entries').freezeHeader).toBe(true);
  });

  it('updates every total when an amount is edited in Excel', () => {
    const edited = buildWorkbook(input);
    const lidl = sheet(edited, 'Entries').rows[5]!;
    lidl[2] = { ...lidl[2]!, v: 2870.5 }; // +1000 on a Food/Home entry
    expect(valueAt(edited, 'Summary', 'B21')).toBeCloseTo(TOTAL + 1000); // Sum
    expect(valueAt(edited, 'Summary', 'B6')).toBeCloseTo(TOTAL + 1000); // Total spent
    expect(valueAt(edited, 'Summary', 'B18')).toBeCloseTo(5210.5); // Food/Home
    expect(valueAt(edited, 'Monthly', 'G3')).toBeCloseTo(TOTAL + 1000); // grand total
    expect(valueAt(edited, 'Entries', 'C12')).toBeCloseTo(TOTAL + 1000); // Entries total
  });

  it('stays valid with no entries', () => {
    const empty = buildWorkbook({ ...input, entries: [], groups: [], months: ['2026-11'] });
    for (const r of formulaResults(empty)) expect(r.value).toEqual(r.cached);
    expect(sheet(empty, 'Entries').autoFilter).toBe('A1:H2');
  });
});

describe('trips', () => {
  it('adds a Trips table to Summary and a Trip column to Entries', () => {
    const withTrip = buildWorkbook({
      ...input,
      entries: input.entries.map((e) =>
        e.note === 'Lunch' || e.note === 'Birthday "gift"' ? { ...e, trip: 'Greece 2026' } : e,
      ),
    });
    for (const r of formulaResults(withTrip)) {
      if (typeof r.cached === 'number') expect(r.value).toBeCloseTo(r.cached, 6);
      else expect(r.value).toEqual(r.cached);
    }
    const summary = sheet(withTrip, 'Summary').rows;
    expect(summary[22]!.map((c) => c?.v)).toEqual([
      'Trip',
      'Amount (RSD)',
      '% of total',
      'Entries',
    ]);
    expect(valueAt(withTrip, 'Summary', 'A24')).toBe('Greece 2026');
    expect(valueAt(withTrip, 'Summary', 'B24')).toBe(7950); // 6.800 + 1.150
    expect(valueAt(withTrip, 'Summary', 'D24')).toBe(2);
    expect(sheet(withTrip, 'Entries').rows[6]![7]).toEqual({ v: 'Greece 2026' });
  });
});

describe('in Serbian', () => {
  const sr = buildWorkbook({ ...input, language: 'sr', periodLabel: 'novembar 2026.' });

  it('names the sheets and headers in Serbian, keeping category names', () => {
    expect(sr.sheets.map((s) => s.name)).toEqual(['Rezime', 'Po mesecima', 'Unosi']);
    expect(sheet(sr, 'Unosi').rows[0]!.map((c) => c?.v)).toEqual([
      'Datum',
      'Vreme',
      'Iznos (RSD)',
      'Kategorija',
      'Potkategorija',
      'Beleška',
      'Mesec',
      'Putovanje',
    ]);
    const summary = sheet(sr, 'Rezime').rows;
    expect(summary[0]![0]?.v).toBe('Pregled troškova');
    expect(summary[5]![0]?.v).toBe('Ukupno potrošeno');
    expect(summary[11]!.map((c) => c?.v)).toEqual([
      'Kategorija',
      'Iznos (RSD)',
      '% od ukupnog',
      'Broj unosa',
      'Planirano (RSD)',
      'Razlika',
    ]);
    expect(summary[12]![0]?.v).toBe('Recurring Expenses');
    expect(sheet(sr, 'Po mesecima').rows[0]![0]?.v).toBe('Mesec');
  });

  it('points every formula at the Serbian Entries sheet', () => {
    const results = formulaResults(sr);
    expect(results.some((r) => r.f.includes('Unosi!$C$2:$C$10'))).toBe(true);
    for (const r of results) {
      if (typeof r.cached === 'number') expect(r.value).toBeCloseTo(r.cached, 6);
      else expect(r.value).toEqual(r.cached);
    }
    expect(valueAt(sr, 'Rezime', 'B6')).toBeCloseTo(26540.5);
  });
});

describe('excelDate', () => {
  it.each([
    ['1900-03-01T00:00:00', 61],
    ['2026-01-01T00:00:00', 46023],
    ['2026-11-30T12:00:00', 46356.5],
  ])('%s is serial %p', (iso, serial) => {
    expect(excelDate(iso)).toBeCloseTo(serial);
  });
});

describe('col', () => {
  it.each([
    [0, 'A'],
    [25, 'Z'],
    [26, 'AA'],
    [27, 'AB'],
  ])('%p → %p', (i, letters) => expect(col(i)).toBe(letters));
});
