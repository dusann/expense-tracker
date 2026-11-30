// Test-only: an in-memory SQLite (sql.js) with the app's real migrations applied.
import { drizzle } from 'drizzle-orm/sql-js';
import initSqlJs from 'sql.js';

import migrations from '../../drizzle/migrations';
import { migrate } from 'drizzle-orm/expo-sqlite/migrator';

import * as schema from './schema';
import type { Db } from './types';

let SQL: Awaited<ReturnType<typeof initSqlJs>> | undefined;

export async function createTestDb(): Promise<Db> {
  SQL ??= await initSqlJs();
  const sqlite = new SQL.Database();
  sqlite.run('PRAGMA foreign_keys = ON');
  const db = drizzle(sqlite, { schema });
  // Same migration bundle and migrator the app uses; it only needs a sync Drizzle session.
  await migrate(db as unknown as Parameters<typeof migrate>[0], migrations);
  return db;
}
