// Development only (web): exposes the database, schema and repository in the browser console as
// `__expenseTracker`, for generating test data and performance checks. Not included in
// production builds (guarded by __DEV__ at the call site).
//
// On web every synchronous SQLite call allocates a SharedArrayBuffer to reach the worker; thousands
// of calls in one tight loop exhaust that memory. Insert generated data in batches
// (`getDb().insert(schema.expenses).values(rows).run()`), not row by row.
import { notifyDataChanged } from '../db/changes';
import { getDb } from '../db/client';
import * as repository from '../db/repository';
import * as schema from '../db/schema';

export function installDevHandle(): void {
  (globalThis as { __expenseTracker?: unknown }).__expenseTracker = {
    getDb,
    schema,
    notifyDataChanged,
    ...repository,
  };
}
