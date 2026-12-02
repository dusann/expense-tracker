// Opens the database in the browser: SQLite compiled to WebAssembly (sql.js), loaded from
// IndexedDB, migrated and prepared by core, then handed to core with setDb(). Every write
// (notifyDataChanged) schedules a save of the whole file back to IndexedDB.
import { subscribeDataChanges } from '@expense-tracker/core/db/changes';
import { getDb, setDb } from '@expense-tracker/core/db/client';
import { generateRecurring } from '@expense-tracker/core/db/recurring';
import * as schema from '@expense-tracker/core/db/schema';
import { prepareDatabase } from '@expense-tracker/core/db/startup';
import type { Db } from '@expense-tracker/core/db/types';
import { drizzle } from 'drizzle-orm/sql-js';
import initSqlJs, { type Database } from 'sql.js';
import wasmUrl from 'sql.js/dist/sql-wasm.wasm?url';

import { loadDatabaseFile, requestPersistentStorage, saveDatabaseFile } from './fileStore';

/** Batches bursts of writes (an import, a restore) into one save. */
const SAVE_DELAY_MS = 250;

let sqlite: Database | undefined;
let saveTimer: ReturnType<typeof setTimeout> | undefined;
let unsubscribe: (() => void) | undefined;
let saving: Promise<void> = Promise.resolve();

function enableForeignKeys(database: Database) {
  database.run('PRAGMA foreign_keys = ON');
}

/** Writes the file now (and waits for any save in progress). */
export function flushDatabase(): Promise<void> {
  clearTimeout(saveTimer);
  saveTimer = undefined;
  const database = sqlite;
  if (!database) return saving;
  // export() closes and reopens the connection, which resets pragmas.
  const bytes = database.export();
  enableForeignKeys(database);
  saving = saving.then(() => saveDatabaseFile(bytes));
  return saving;
}

function scheduleSave() {
  clearTimeout(saveTimer);
  saveTimer = setTimeout(() => void flushDatabase(), SAVE_DELAY_MS);
}

/** Leaving or hiding the tab: write a pending save now rather than after the delay. */
function onLeave() {
  if (saveTimer !== undefined) void flushDatabase();
}

/** Hidden: save now. Visible again: a new month may have started (same as mobile's foreground). */
function onVisibilityChange() {
  if (document.visibilityState === 'hidden') onLeave();
  else generateRecurring(getDb());
}

export async function openDatabase(): Promise<Db> {
  requestPersistentStorage();
  const SQL = await initSqlJs({ locateFile: () => wasmUrl });
  sqlite = new SQL.Database(await loadDatabaseFile());
  enableForeignKeys(sqlite);
  const db: Db = drizzle(sqlite, { schema });
  setDb(db);
  await prepareDatabase(db);
  await flushDatabase(); // migrations, first-launch seed or recurring may have changed it
  unsubscribe = subscribeDataChanges(scheduleSave);
  document.addEventListener('visibilitychange', onVisibilityChange);
  window.addEventListener('pagehide', onLeave);
  if (import.meta.env.DEV) (await import('@expense-tracker/core/dev/devHandle')).installDevHandle();
  return db;
}

/** Saves and closes the database (this tab hands it to another one). */
export async function closeDatabase(): Promise<void> {
  await flushDatabase();
  unsubscribe?.();
  document.removeEventListener('visibilitychange', onVisibilityChange);
  window.removeEventListener('pagehide', onLeave);
  setDb(undefined);
  sqlite?.close();
  sqlite = undefined;
}
