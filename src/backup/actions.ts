// Back up to a JSON file (share sheet / download) and restore from one.
import { strToU8 } from 'fflate';

import { backupFileName, type Backup, createBackup, parseBackup, restoreBackup } from '@/db/backup';
import { getDb } from '@/db/client';
import { generateRecurring } from '@/db/recurring';
import { setSetting } from '@/db/repository';
import { toLocalIso } from '@/lib/dates';
import { pickTextFile } from '@/lib/pickTextFile';
import { shareFile } from '@/lib/shareFile';
import { useUiStore } from '@/store/ui';

/** Writes the backup and hands it to the share sheet; records when it was made. */
export async function runBackup(now = new Date()): Promise<string> {
  const db = getDb();
  const fileName = backupFileName(now);
  await shareFile({
    bytes: strToU8(JSON.stringify(createBackup(db, now), null, 1)),
    fileName,
    mimeType: 'application/json',
    uti: 'public.json',
  });
  setSetting(db, 'last_backup_at', toLocalIso(now));
  return fileName;
}

/** Lets the user pick a backup file and validates it. Null when cancelled; throws if invalid. */
export async function pickBackup(): Promise<Backup | null> {
  const file = await pickTextFile(['application/json', 'text/plain']);
  return file ? parseBackup(file.text) : null;
}

/** Replaces all data with the backup, then fills in any recurring months it's missing. */
export function applyBackup(backup: Backup): void {
  const db = getDb();
  restoreBackup(db, backup);
  generateRecurring(db);
  useUiStore.setState({ selectedPeriod: null, historyGroupId: null });
}
