// The shell in Serbian: sidebar, the expense dialog, the saved toast with Undo, a row's relative
// date, and a live language switch.
import { getDb } from '@expense-tracker/core/db/client';
import { setLanguage } from '@expense-tracker/core/db/language';
import { listExpenses } from '@expense-tracker/core/db/repository';
import type { Db } from '@expense-tracker/core/db/types';
import { ALL_TIME } from '@expense-tracker/core/lib/dates';
import { act, screen, within } from '@testing-library/react';

import { renderApp, setupDb } from '@/test/renderApp';

let db: Db;

beforeEach(async () => {
  db = await setupDb();
});

it('adds an expense in Serbian', async () => {
  setLanguage(db, 'sr');
  const { user } = renderApp('/entries');
  const nav = screen.getByRole('navigation', { name: 'Glavni meni' });
  for (const name of ['Pregled', 'Istorija', 'Unosi', 'Putovanja', 'Kategorije', 'Podešavanja'])
    expect(within(nav).getByRole('link', { name })).toBeInTheDocument();

  await user.click(screen.getByRole('button', { name: 'Dodaj trošak' }));
  const dialog = await screen.findByRole('dialog', { name: 'Novi trošak' });
  expect(within(dialog).getByRole('button', { name: 'Sačuvaj' })).toBeDisabled();
  await user.type(within(dialog).getByLabelText('Iznos'), '1250');
  await user.click(within(dialog).getByRole('button', { name: 'Sačuvaj' }));

  const toast = screen.getByRole('status');
  expect(toast).toHaveTextContent('Sačuvano 1.250 RSD');
  // The new row: uncategorized, dated "Danas, 14:05" (or just the time under a "Danas" header).
  expect(screen.getAllByText('Bez kategorije').length).toBeGreaterThan(0);
  expect(screen.getByRole('button', { name: /^Bez kategorije, 1\.250 RSD, / })).toBeInTheDocument();

  await user.click(within(toast).getByRole('button', { name: 'Poništi' }));
  expect(listExpenses(db, ALL_TIME)).toHaveLength(0);
});

it('shows "Danas, …" on a row of the overview', async () => {
  setLanguage(db, 'sr');
  const { user } = renderApp('/');
  await user.keyboard('n');
  await user.type(await screen.findByLabelText('Iznos'), '450{Enter}');
  expect(
    screen.getByRole('button', { name: /^Bez kategorije, 450 RSD, Danas, \d{1,2}:\d{2}$/ }),
  ).toBeInTheDocument();
});

it('switches the sidebar to Serbian live', async () => {
  renderApp('/');
  expect(screen.getByRole('link', { name: 'Overview' })).toBeInTheDocument();
  expect(screen.getByText('Data stays in this browser.')).toBeInTheDocument();

  act(() => setLanguage(getDb(), 'sr'));
  expect(screen.getByRole('link', { name: 'Pregled' })).toBeInTheDocument();
  expect(screen.getByRole('link', { name: 'Stalni troškovi' })).toBeInTheDocument();
  expect(screen.getByRole('button', { name: 'Dodaj trošak' })).toHaveAttribute(
    'title',
    'Dodaj trošak (N)',
  );
  expect(screen.getByText('Podaci ostaju u ovom pregledaču.')).toBeInTheDocument();
});
