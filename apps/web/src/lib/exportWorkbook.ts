// Builds the Excel workbook for a period (core) and downloads it.
import { getDb } from '@expense-tracker/core/db/client';
import { loadExport } from '@expense-tracker/core/db/export';
import type { ExportPeriod } from '@expense-tracker/core/export/period';
import { buildWorkbook } from '@expense-tracker/core/export/workbook';
import { toXlsx } from '@expense-tracker/core/export/xlsx';

import { downloadFile } from './files';

export const XLSX_MIME = 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet';

export function exportWorkbook(period: ExportPeriod, now = new Date()): string {
  const { input, fileName } = loadExport(getDb(), period, now);
  downloadFile(toXlsx(buildWorkbook(input)), fileName, XLSX_MIME);
  return fileName;
}
