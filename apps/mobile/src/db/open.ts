// Opens the database on the device (expo-sqlite; WebAssembly in a worker on web) and hands it to
// core (setDb). It opens asynchronously at startup; after that all access is sync via getDb().
import { setDb } from '@expense-tracker/core/db/client';
import * as schema from '@expense-tracker/core/db/schema';
import type { Db } from '@expense-tracker/core/db/types';
import { setIdGenerator } from '@expense-tracker/core/lib/id';
import { drizzle } from 'drizzle-orm/expo-sqlite';
import { randomUUID } from 'expo-crypto';
import { openDatabaseAsync } from 'expo-sqlite';

// Hermes has no crypto.randomUUID.
setIdGenerator(randomUUID);

let instance: Db | undefined;

export async function openAppDatabase(): Promise<Db> {
  if (!instance) {
    const sqlite = await openDatabaseAsync('expenses.db', { enableChangeListener: true });
    await sqlite.execAsync('PRAGMA foreign_keys = ON');
    instance = drizzle(sqlite, { schema });
    setDb(instance);
  }
  return instance;
}
