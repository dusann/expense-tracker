// Builds the Excel workbook for a period (core) and downloads it. The Excel writer (~425 KB) is
// loaded on first export, so it isn't part of the app's startup download.
import { getDb } from '@expense-tracker/core/db/client';
import { loadExport } from '@expense-tracker/core/db/export';
import type { ExportPeriod } from '@expense-tracker/core/export/period';
import { currentLanguage, type Language } from '@expense-tracker/core/i18n';

import { downloadFile } from './files';

export const XLSX_MIME = 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet';

/** The workbook's text follows `language` (the app's language by default). */
export async function exportWorkbook(
  period: ExportPeriod,
  now = new Date(),
  language: Language = currentLanguage(),
): Promise<string> {
  const [{ buildWorkbook }, { toXlsx }] = await Promise.all([
    import('@expense-tracker/core/export/workbook'),
    import('@expense-tracker/core/export/xlsx'),
  ]);
  const { input, fileName } = loadExport(getDb(), period, now, language);
  downloadFile(toXlsx(buildWorkbook(input)), fileName, XLSX_MIME);
  return fileName;
}
