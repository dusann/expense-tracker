// The app's open database. Each app opens it its own way (expo-sqlite on mobile, sql.js on web)
// and hands it over with setDb(); after that every read and write goes through getDb() (sync).
import type { Db } from './types';

let current: Db | undefined;

export function setDb(db: Db | undefined): void {
  current = db;
}

/** The open database. Only valid after the app's startup has opened it. */
export function getDb(): Db {
  if (!current) throw new Error('Database is not open yet');
  return current;
}
