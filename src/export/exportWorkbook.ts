// Builds the workbook for a period and hands it to the platform's share sheet / download.
import { getDb } from '@/db/client';
import { loadExport } from '@/db/export';
import { shareFile } from '@/lib/shareFile';

import type { ExportPeriod } from './period';
import { buildWorkbook } from './workbook';
import { toXlsx } from './xlsx';

export const XLSX_MIME = 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet';

export async function exportWorkbook(period: ExportPeriod, now = new Date()): Promise<string> {
  const { input, fileName } = loadExport(getDb(), period, now);
  await shareFile({
    bytes: toXlsx(buildWorkbook(input)),
    fileName,
    mimeType: XLSX_MIME,
    uti: 'org.openxmlformats.spreadsheetml.sheet',
  });
  return fileName;
}
