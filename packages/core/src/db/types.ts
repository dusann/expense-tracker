import type { BaseSQLiteDatabase } from 'drizzle-orm/sqlite-core';

import type * as schema from './schema';

/**
 * Any synchronous Drizzle SQLite database with our schema: expo-sqlite in the app,
 * sql.js in tests. The repository only depends on this type.
 */
export type Db = BaseSQLiteDatabase<'sync', any, typeof schema>;
