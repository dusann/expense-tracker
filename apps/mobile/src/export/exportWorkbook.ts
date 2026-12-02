// Builds the workbook for a period and hands it to the platform's share sheet / download.
import { getDb } from '@expense-tracker/core/db/client';
import { loadExport } from '@expense-tracker/core/db/export';
import { shareFile } from '@/lib/shareFile';

import type { ExportPeriod } from '@expense-tracker/core/export/period';
import { currentLanguage, type Language } from '@expense-tracker/core/i18n';
import { buildWorkbook } from '@expense-tracker/core/export/workbook';
import { toXlsx } from '@expense-tracker/core/export/xlsx';

export const XLSX_MIME = 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet';

/** The workbook's text follows `language` (the app's language by default). */
export async function exportWorkbook(
  period: ExportPeriod,
  now = new Date(),
  language: Language = currentLanguage(),
): Promise<string> {
  const { input, fileName } = loadExport(getDb(), period, now, language);
  await shareFile({
    bytes: toXlsx(buildWorkbook(input)),
    fileName,
    mimeType: XLSX_MIME,
    uti: 'org.openxmlformats.spreadsheetml.sheet',
  });
  return fileName;
}
