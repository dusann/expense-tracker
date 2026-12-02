import { getBudget } from '@expense-tracker/core/db/budgets';
import { addExpense, listExpenses } from '@expense-tracker/core/db/repository';
import type { Db } from '@expense-tracker/core/db/types';
import { ALL_TIME, periodKeyFor } from '@expense-tracker/core/lib/dates';
import { screen, within } from '@testing-library/react';

import { renderApp, setupDb } from '@/test/renderApp';

let db: Db;
const thisMonth = periodKeyFor(new Date(), 1);

beforeEach(async () => {
  db = await setupDb();
  addExpense(db, { amountMinor: 395_000, note: 'Maxi' });
});

it('adds an expense from the keyboard: N, amount, Enter', async () => {
  const { user } = renderApp('/');
  await user.keyboard('n');
  const amount = await screen.findByLabelText('Amount');
  expect(amount).toHaveFocus();
  await user.type(amount, '1250{Enter}');

  expect(listExpenses(db, ALL_TIME).some((e) => e.amountMinor === 125_000)).toBe(true);
  expect(screen.getByRole('status')).toHaveTextContent('Saved 1.250 RSD');
  // Undo removes it again.
  await user.click(within(screen.getByRole('status')).getByRole('button', { name: 'Undo' }));
  expect(listExpenses(db, ALL_TIME).some((e) => e.amountMinor === 125_000)).toBe(false);
});

it('shows the month total and sets a budget', async () => {
  const { user } = renderApp('/');
  expect(screen.getByRole('region', { name: 'Spent this month' })).toHaveTextContent('3.950');

  await user.click(screen.getByRole('button', { name: 'Set a monthly budget' }));
  await user.type(screen.getByLabelText('Budget each month'), '5000{Enter}');

  expect(getBudget(db, thisMonth)).toBe(500_000);
  expect(
    screen.getByRole('button', { name: '79% of budget: 3.950 of 5.000 RSD, 1.050 RSD left' }),
  ).toBeInTheDocument();
});
