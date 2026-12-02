// Startup: own the database (one tab at a time), open it, then show the app. Other states:
// another tab owns it ("Use here" takes it over), this tab gave it away, or opening failed.
import { useI18n } from '@expense-tracker/core/i18n';
import { useEffect, useState } from 'react';

import { App } from './App';
import { Button } from './components/Button';
import { closeDatabase, openDatabase } from './db/open';
import { acquireTabLock, requestTakeover, type TabLock } from './db/tabLock';

type State =
  | { kind: 'loading' }
  | { kind: 'ready' }
  | { kind: 'elsewhere'; moved: boolean }
  | { kind: 'error'; message: string };

/** Set while Boot is mounted: another tab took the database over. */
let onMoved: (() => void) | undefined;

/** Owns the database (or finds another tab does), then opens it. */
async function start(lock: Promise<TabLock | null>): Promise<State> {
  try {
    const owned = await lock;
    if (!owned) return { kind: 'elsewhere', moved: false };
    owned.onTakeover(async () => {
      await closeDatabase();
      onMoved?.();
    });
    await openDatabase();
    return { kind: 'ready' };
  } catch (error) {
    return { kind: 'error', message: error instanceof Error ? error.message : String(error) };
  }
}

/** One startup per page load (StrictMode runs effects twice in development). */
let starting: Promise<State> | undefined;

export function Boot() {
  const { t } = useI18n();
  const [state, setState] = useState<State>({ kind: 'loading' });

  useEffect(() => {
    onMoved = () => setState({ kind: 'elsewhere', moved: true });
    starting ??= start(acquireTabLock(false));
    void starting.then(setState);
    return () => {
      onMoved = undefined;
    };
  }, []);

  if (state.kind === 'loading') return null;
  if (state.kind === 'ready') return <App />;
  return (
    <main className="boot">
      <div className="boot-card">
        {state.kind === 'error' ? (
          <>
            <h1 className="t-sheet-title">{t('shell.couldNotOpenData')}</h1>
            <p className="t-meta muted">{state.message}</p>
          </>
        ) : (
          <>
            <h1 className="t-sheet-title">
              {state.moved ? t('shell.openElsewhere') : t('shell.alreadyOpen')}
            </h1>
            <p className="t-meta muted">{t('shell.oneTabAtATime')}</p>
            <Button
              onClick={() => {
                setState({ kind: 'loading' });
                starting = start(requestTakeover());
                void starting.then(setState);
              }}
            >
              {t('shell.useHere')}
            </Button>
          </>
        )}
      </div>
    </main>
  );
}
