import { useMemo, useSyncExternalStore } from 'react';

import { getDataVersion, subscribeDataChanges } from '../db/changes';
import { getDb } from '../db/client';
import type { Db } from '../db/types';

/** Bumps whenever the repository writes. */
export function useDataVersion(): number {
  return useSyncExternalStore(subscribeDataChanges, getDataVersion, getDataVersion);
}

/**
 * Runs a synchronous repository read; re-runs it when data changes or when `read` changes.
 * The React Compiler memoizes the caller's closure by what it captures, so
 * `useDbQuery((db) => periodTotal(db, range))` re-queries only when `range` or the data change.
 */
export function useDbQuery<T>(read: (db: Db) => T): T {
  // The compiler assumes `read(getDb())` is pure and would cache it on `read` alone, but a database
  // read returns new data for the same inputs. Keep the compiler out of this one hook.
  'use no memo';
  const version = useDataVersion();
  return useMemo(() => ({ version, value: read(getDb()) }), [read, version]).value;
}
