// Test-only: an in-memory SQLite (sql.js) with the app's real migrations applied.
import { drizzle } from 'drizzle-orm/sql-js';
import initSqlJs from 'sql.js';

import * as schema from './schema';
import { migrateDatabase } from './startup';
import type { Db } from './types';

let SQL: Awaited<ReturnType<typeof initSqlJs>> | undefined;

export async function createTestDb(): Promise<Db> {
  SQL ??= await initSqlJs();
  const sqlite = new SQL.Database();
  sqlite.run('PRAGMA foreign_keys = ON');
  const db = drizzle(sqlite, { schema });
  await migrateDatabase(db);
  return db;
}
