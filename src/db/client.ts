// The app's single database connection (expo-sqlite; WebAssembly in a worker on web).
// It is opened asynchronously at startup (the web worker loads async); after that, all
// access is synchronous through getDb().
import { drizzle, type ExpoSQLiteDatabase } from 'drizzle-orm/expo-sqlite';
import { openDatabaseAsync } from 'expo-sqlite';

import * as schema from './schema';
import type { Db } from './types';

let instance: ExpoSQLiteDatabase<typeof schema> | undefined;

export async function openAppDatabase(): Promise<ExpoSQLiteDatabase<typeof schema>> {
  if (!instance) {
    const sqlite = await openDatabaseAsync('expenses.db', { enableChangeListener: true });
    await sqlite.execAsync('PRAGMA foreign_keys = ON');
    instance = drizzle(sqlite, { schema });
  }
  return instance;
}

/** The open database. Only valid after startup (useDatabaseReady) has finished. */
export function getDb(): Db {
  if (!instance) throw new Error('Database is not open yet');
  return instance;
}
