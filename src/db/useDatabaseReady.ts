import { migrate } from 'drizzle-orm/expo-sqlite/migrator';
import { useEffect, useState } from 'react';
import { Platform } from 'react-native';

import migrations from '../../drizzle/migrations';

import { openAppDatabase } from './client';
import { purgeDeleted } from './repository';
import { seedIfEmpty } from './seed';

let startup: Promise<void> | undefined;

/** Open, migrate, first-launch seed and the 30-day purge — once per app process. */
function prepareDatabase(): Promise<void> {
  startup ??= (async () => {
    const db = await openAppDatabase();
    await migrate(db, migrations);
    seedIfEmpty(db);
    purgeDeleted(db);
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
