// Startup work every app runs once the database is open: migrations, first-launch seed,
// the 30-day purge of deleted expenses and this month's recurring expenses.
import { migrate } from 'drizzle-orm/expo-sqlite/migrator';

import migrations from '../../drizzle/migrations';

import { loadLanguage } from './language';
import { generateRecurring } from './recurring';
import { purgeDeleted } from './repository';
import { seedIfEmpty } from './seed';
import type { Db } from './types';

/**
 * Applies the Drizzle migrations. The expo-sqlite migrator only needs a sync Drizzle session,
 * so it runs the same bundle on expo-sqlite (mobile) and sql.js (web, tests).
 */
export async function migrateDatabase(db: Db): Promise<void> {
  await migrate(db as unknown as Parameters<typeof migrate>[0], migrations);
}

export async function prepareDatabase(db: Db): Promise<void> {
  await migrateDatabase(db);
  seedIfEmpty(db);
  loadLanguage(db);
  purgeDeleted(db);
  generateRecurring(db);
}
