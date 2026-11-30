import { migrate } from 'drizzle-orm/expo-sqlite/migrator';
import { useEffect, useState } from 'react';

import { requestPersistentStorage } from '@/lib/persistStorage';
import { Platform } from 'react-native';

import migrations from '../../drizzle/migrations';

import { openAppDatabase } from './client';
import { generateRecurring } from './recurring';
import { purgeDeleted } from './repository';
import { seedIfEmpty } from './seed';

let startup: Promise<void> | undefined;

/** Open, migrate, first-launch seed, the 30-day purge and recurring generation — once per process. */
function prepareDatabase(): Promise<void> {
  startup ??= (async () => {
    requestPersistentStorage();
    const db = await openAppDatabase();
    await migrate(db, migrations);
    seedIfEmpty(db);
    purgeDeleted(db);
    generateRecurring(db);
    if (__DEV__ && Platform.OS === 'web') (await import('@/dev/devHandle')).installDevHandle();
  })();
  return startup;
}

export function useDatabaseReady(): { ready: boolean; error: Error | null } {
  const [state, setState] = useState<{ ready: boolean; error: Error | null }>({
    ready: false,
    error: null,
  });

  useEffect(() => {
    prepareDatabase().then(
      () => setState({ ready: true, error: null }),
      (error: unknown) =>
        setState({
          ready: false,
          error: error instanceof Error ? error : new Error(String(error)),
        }),
    );
  }, []);

  return state;
}
