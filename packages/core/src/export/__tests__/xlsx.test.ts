import { strFromU8, unzipSync } from 'fflate';
import XLSX from 'xlsx-js-style';

import { buildWorkbook } from '../workbook';
import { toXlsx } from '../xlsx';

const spec = buildWorkbook({
  periodLabel: 'November 2026',
  exportedAt: new Date(2026, 10, 30),
  currency: 'RSD',
  days: 30,
  months: ['2026-11'],
  groups: [],
  entries: [
    {
      spentAt: '2026-11-30T14:32:00',
      amountMinor: 234000,
      group: 'Food/Home',
      category: '',
      note: 'Maxi',
      month: '2026-11',
      trip: '',
    },
    {
      spentAt: '2026-11-30T12:10:00',
      amountMinor: 115000,
      group: 'Going Out',
      category: '',
      note: 'Lunch',
      month: '2026-11',
      trip: '',
    },
  ],
});

describe('toXlsx', () => {
  const bytes = toXlsx(spec);
  const files = unzipSync(bytes);
  const xml = (path: string) => strFromU8(files[path]!);

  it('writes a valid xlsx with the three sheets in order', () => {
    const wb = XLSX.read(bytes, { type: 'array', cellFormula: true });
    expect(wb.SheetNames).toEqual(['Summary', 'Monthly', 'Entries']);
    expect(wb.Sheets.Entries!.C2).toMatchObject({ t: 'n', v: 2340 });
    expect((wb.Sheets.Summary!.B15 as { f: string }).f).toBe('SUM(Entries!$C$2:$C$3)'); // Sum row
  });

  it('freezes the header row of Monthly and Entries only', () => {
    expect(xml('xl/worksheets/sheet1.xml')).not.toContain('state="frozen"');
    expect(xml('xl/worksheets/sheet2.xml')).toContain('<pane ySplit="1" topLeftCell="A2"');
    expect(xml('xl/worksheets/sheet3.xml')).toContain('state="frozen"');
  });

  it('adds the AutoFilter, number formats, header fill and column widths', () => {
    expect(xml('xl/worksheets/sheet3.xml')).toContain('<autoFilter ref="A1:H3"');
    expect(xml('xl/workbook.xml')).toContain('_xlnm._FilterDatabase');
    const styles = xml('xl/styles.xml');
    for (const format of ['yyyy-mm-dd', 'hh:mm', '0.0%']) {
      expect(styles).toContain(`formatCode="${format}"`);
    }
    expect(styles).toContain('numFmtId="4"'); // built-in #,##0.00
    expect(styles).toContain('EAF4EE'); // header fill (selectedTint)
    expect(xml('xl/worksheets/sheet3.xml')).toMatch(/<cols>.*<col /);
  });

  it('keeps formulas with cached values', () => {
    const entries = xml('xl/worksheets/sheet3.xml');
    expect(entries).toMatch(/<f>SUBTOTAL\(109,C2:C3\)<\/f><v>3490<\/v>/);
  });
});
