// Back up to a JSON file (download) and restore from one (same files as the mobile app).
import {
  type Backup,
  backupFileName,
  createBackup,
  parseBackup,
  restoreBackup,
} from '@expense-tracker/core/db/backup';
import { getDb } from '@expense-tracker/core/db/client';
import { generateRecurring } from '@expense-tracker/core/db/recurring';
import { setSetting } from '@expense-tracker/core/db/repository';
import { toLocalIso } from '@expense-tracker/core/lib/dates';
import { useUiStore } from '@expense-tracker/core/store/ui';
import { strToU8 } from 'fflate';

import { downloadFile, pickTextFile } from './files';

/** Downloads the backup and records when it was made. Returns the file name. */
export function runBackup(now = new Date()): string {
  const db = getDb();
  const fileName = backupFileName(now);
  downloadFile(
    strToU8(JSON.stringify(createBackup(db, now), null, 1)),
    fileName,
    'application/json',
  );
  setSetting(db, 'last_backup_at', toLocalIso(now));
  return fileName;
}

/** Lets the user pick a backup file and validates it. Null when cancelled; throws if invalid. */
export async function pickBackup(): Promise<Backup | null> {
  const file = await pickTextFile(['application/json', 'text/plain', '.json']);
  return file ? parseBackup(file.text) : null;
}

/** Replaces all data with the backup, then fills in any recurring months it's missing. */
export function applyBackup(backup: Backup): void {
  const db = getDb();
  restoreBackup(db, backup);
  generateRecurring(db);
  useUiStore.setState({ selectedPeriod: null, historyGroupId: null });
}
