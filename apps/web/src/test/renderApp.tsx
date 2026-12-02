// Screen tests: the real app on an in-memory database (sql.js with the real migrations), at a URL.
import { setDb } from '@expense-tracker/core/db/client';
import { seedWithSamples } from '@expense-tracker/core/db/test-seed';
import { createTestDb } from '@expense-tracker/core/db/test-db';
import type { Db } from '@expense-tracker/core/db/types';
import { useUiStore } from '@expense-tracker/core/store/ui';
import { render } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router';

import { App } from '@/App';
import { useDialogs } from '@/store/dialogs';

/** A fresh seeded database, installed as the app's database. */
export async function setupDb(): Promise<Db> {
  const db = await createTestDb();
  seedWithSamples(db);
  setDb(db);
  useUiStore.setState({ selectedPeriod: null, historyGroupId: null, toast: null });
  useDialogs.setState({ dialog: null });
  return db;
}

export function renderApp(path = '/') {
  const user = userEvent.setup();
  const view = render(
    <MemoryRouter initialEntries={[path]}>
      <App />
    </MemoryRouter>,
  );
  return { user, ...view };
}
