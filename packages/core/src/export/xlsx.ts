/// <reference path="../types/xlsx-js-style.d.ts" />
// Writes a WorkbookSpec to .xlsx bytes with xlsx-js-style (SheetJS + cell styles). The library
// can't freeze panes, so the generated zip is post-processed to freeze each sheet's header row.
import { strFromU8, strToU8, unzipSync, zipSync } from 'fflate';
import XLSX from 'xlsx-js-style';

import { colors } from '../theme/tokens';

import { type Cell, type CellStyle, col, type WorkbookSpec } from './workbook';

const hex = (color: string) => color.replace('#', '').toUpperCase();

const STYLES: Record<CellStyle, object> = {
  title: { font: { bold: true, sz: 14 } },
  header: {
    font: { bold: true, color: { rgb: hex(colors.primaryPressed) } },
    fill: { patternType: 'solid', fgColor: { rgb: hex(colors.selectedTint) } },
    border: { bottom: { style: 'thin', color: { rgb: hex(colors.border) } } },
  },
  label: { font: { color: { rgb: hex(colors.textSecondary) } } },
  bold: { font: { bold: true } },
  indent: { alignment: { indent: 1 } },
  sum: {
    font: { bold: true },
    border: { top: { style: 'medium', color: { rgb: hex(colors.text) } } },
  },
};

function toCell(cell: Cell): object {
  const style = cell.s ? STYLES[cell.s] : undefined;
  const base = cell.f ? { f: cell.f } : {};
  if (typeof cell.v === 'number') return { ...base, t: 'n', v: cell.v, z: cell.z, s: style };
  return { ...base, t: 's', v: cell.v ?? '', s: style };
}

const FROZEN_VIEW =
  '<sheetView workbookViewId="0"><pane ySplit="1" topLeftCell="A2" activePane="bottomLeft" state="frozen"/>' +
  '<selection pane="bottomLeft" activeCell="A2" sqref="A2"/></sheetView>';

/** Freezes row 1 of the given sheets (1-based sheet numbers) inside the .xlsx zip. */
export function freezeHeaderRows(bytes: Uint8Array, sheetNumbers: number[]): Uint8Array {
  const files = unzipSync(bytes);
  for (const n of sheetNumbers) {
    const path = `xl/worksheets/sheet${n}.xml`;
    const xml = strFromU8(files[path]!);
    const patched = xml.replace(/<sheetView workbookViewId="0"\s*\/>/, FROZEN_VIEW);
    if (patched === xml) throw new Error(`Couldn't freeze ${path}`);
    files[path] = strToU8(patched);
  }
  return zipSync(files, { level: 6 });
}

export function toXlsx(spec: WorkbookSpec): Uint8Array {
  const workbook = XLSX.utils.book_new();
  for (const sheet of spec.sheets) {
    const ws: Record<string, unknown> = {};
    let maxCol = 0;
    sheet.rows.forEach((row, r) =>
      row.forEach((cell, c) => {
        if (!cell) return;
        ws[`${col(c)}${r + 1}`] = toCell(cell);
        maxCol = Math.max(maxCol, c);
      }),
    );
    ws['!ref'] =
      `A1:${col(Math.max(maxCol, sheet.widths.length - 1))}${Math.max(1, sheet.rows.length)}`;
    ws['!cols'] = sheet.widths.map((wch) => ({ wch }));
    if (sheet.autoFilter) ws['!autofilter'] = { ref: sheet.autoFilter };
    XLSX.utils.book_append_sheet(workbook, ws, sheet.name);
  }
  const bytes = new Uint8Array(XLSX.write(workbook, { type: 'array', bookType: 'xlsx' }));
  const frozen = spec.sheets.flatMap((s, i) => (s.freezeHeader ? [i + 1] : []));
  return frozen.length ? freezeHeaderRows(bytes, frozen) : bytes;
}
