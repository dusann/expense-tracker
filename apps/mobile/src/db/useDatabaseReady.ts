import { prepareDatabase as runStartupTasks } from '@expense-tracker/core/db/startup';
import { useEffect, useState } from 'react';
import { Platform } from 'react-native';

import { requestPersistentStorage } from '@/lib/persistStorage';

import { openAppDatabase } from './open';
import { isLockedByAnotherTab, TabReleasedError } from './openError';
import { announceReleased, isTakingOver, wasReleased } from './tabHandover';

let startup: Promise<void> | undefined;

/** Tries while the tab that held the database lets go of it ("Use here", web). */
const TAKEOVER_ATTEMPTS = 10;
const TAKEOVER_RETRY_MS = 300;

async function openDatabase() {
  if (wasReleased()) {
    announceReleased();
    throw new TabReleasedError();
  }
  const attempts = isTakingOver() ? TAKEOVER_ATTEMPTS : 1;
  for (let attempt = 1; ; attempt++) {
    try {
      return await openAppDatabase();
    } catch (error) {
      if (attempt >= attempts || !isLockedByAnotherTab(error)) throw error;
      await new Promise((resolve) => setTimeout(resolve, TAKEOVER_RETRY_MS));
    }
  }
}

/** Open, migrate, first-launch seed, the 30-day purge and recurring generation — once per process. */
function prepareDatabase(): Promise<void> {
  startup ??= (async () => {
    requestPersistentStorage();
    await runStartupTasks(await openDatabase());
    if (__DEV__ && Platform.OS === 'web')
      (await import('@expense-tracker/core/dev/devHandle')).installDevHandle();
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
