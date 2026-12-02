import {
  generatedSummary,
  generateRecurring,
  recurringOverview,
} from '@expense-tracker/core/db/recurring';
import type { Db } from '@expense-tracker/core/db/types';
import { periodKeyFor } from '@expense-tracker/core/lib/dates';
import { screen, within } from '@testing-library/react';

import { renderApp, setupDb } from '@/test/renderApp';

let db: Db;
const items = () => recurringOverview(db).categories.flatMap((c) => c.items);
const toast = () => screen.getByRole('status');

beforeEach(async () => {
  db = await setupDb();
  generateRecurring(db);
});

it('lists the template grouped by category, with subtotals and the monthly total', () => {
  renderApp('/recurring');
  expect(screen.getByRole('heading', { name: 'Recurring expenses' })).toBeInTheDocument();
  const summary = screen.getByRole('region', { name: 'Monthly total' });
  expect(summary).toHaveTextContent('Added automatically on the 1st of every month');
  expect(summary).toHaveTextContent('14.000RSD / month');
  expect(summary).toHaveTextContent('Counted under Recurring Expenses · 6 active, 1 paused');

  // Utilities has two items: a category row with the subtotal, then the items.
  const utilities = screen.getByRole('heading', { name: 'Utilities' }).parentElement!;
  expect(utilities).toHaveTextContent('6.000');
  expect(screen.getByRole('button', { name: 'Electricity, 3.000 RSD' })).toBeInTheDocument();
  expect(
    screen.getByRole('button', { name: 'Car maintenance, amount varies' }),
  ).toBeInTheDocument();
  // Single-item categories show only the category row.
  expect(screen.queryByRole('heading', { name: 'Tax' })).not.toBeInTheDocument();
  expect(screen.getByRole('button', { name: 'Tax, amount varies' })).toHaveTextContent('Varies');
  expect(screen.getByRole('button', { name: 'Gym, paused' })).toHaveTextContent('Paused');
});

it('adds a fixed item that also counts this month', async () => {
  const { user } = renderApp('/recurring');
  await user.click(screen.getByRole('button', { name: 'Add recurring expense' }));
  const dialog = screen.getByRole('dialog', { name: 'New recurring expense' });
  const save = within(dialog).getByRole('button', { name: 'Save' });
  expect(save).toBeDisabled();

  const name = within(dialog).getByLabelText('Name');
  expect(name).toHaveFocus();
  await user.type(name, 'Netflix');
  await user.type(within(dialog).getByLabelText('Amount each month'), '1200');
  await user.click(within(dialog).getByRole('switch', { name: /^Also add to / }));
  await user.click(save);

  expect(toast()).toHaveTextContent('Added Netflix');
  expect(screen.getByRole('button', { name: 'Netflix, 1.200 RSD' })).toBeInTheDocument();
  expect(screen.getByRole('region', { name: 'Monthly total' })).toHaveTextContent('15.200');
  const summary = generatedSummary(db, periodKeyFor(new Date(), 1));
  expect(summary.addedMinor).toBe(1_520_000); // 14.000 + 1.200
});

it('saves a varies item without an amount, in the chosen subcategory', async () => {
  const { user } = renderApp('/recurring');
  await user.click(screen.getByRole('button', { name: 'Add recurring expense' }));
  const dialog = screen.getByRole('dialog', { name: 'New recurring expense' });
  await user.type(within(dialog).getByLabelText('Name'), 'Water');
  await user.click(within(dialog).getByRole('button', { name: 'Varies' }));
  expect(within(dialog).queryByLabelText('Amount each month')).not.toBeInTheDocument();
  await user.click(within(dialog).getByRole('button', { name: 'Tax' }));
  await user.click(within(dialog).getByRole('button', { name: 'Save' }));

  const water = items().find((i) => i.name === 'Water');
  expect(water?.defaultAmountMinor).toBeNull();
  expect(water?.categoryName).toBe('Tax');
  // No new entry this month unless asked for.
  expect(generatedSummary(db, periodKeyFor(new Date(), 1)).count).toBe(6);
});

it('pauses and resumes an item from the edit dialog', async () => {
  const { user } = renderApp('/recurring');
  await user.click(screen.getByRole('button', { name: 'Fuel, 6.000 RSD' }));
  let dialog = screen.getByRole('dialog', { name: 'Edit recurring expense' });
  expect(within(dialog).getByLabelText('Name')).toHaveValue('Fuel');
  await user.click(within(dialog).getByRole('switch', { name: /^Paused/ }));
  await user.click(within(dialog).getByRole('button', { name: 'Save' }));

  expect(toast()).toHaveTextContent('Saved Fuel');
  expect(screen.getByRole('button', { name: 'Fuel, paused' })).toBeInTheDocument();
  expect(screen.getByRole('region', { name: 'Monthly total' })).toHaveTextContent('8.000');

  await user.click(screen.getByRole('button', { name: 'Fuel, paused' }));
  dialog = screen.getByRole('dialog', { name: 'Edit recurring expense' });
  await user.click(within(dialog).getByRole('switch', { name: /^Paused/ }));
  await user.click(within(dialog).getByRole('button', { name: 'Save' }));
  expect(screen.getByRole('button', { name: 'Fuel, 6.000 RSD' })).toBeInTheDocument();
});

it('deletes an item with undo', async () => {
  const { user } = renderApp('/recurring');
  await user.click(screen.getByRole('button', { name: 'Electricity, 3.000 RSD' }));
  await user.click(screen.getByRole('button', { name: 'Delete recurring expense' }));

  expect(toast()).toHaveTextContent('Deleted Electricity');
  expect(screen.queryByRole('button', { name: 'Electricity, 3.000 RSD' })).not.toBeInTheDocument();
  expect(items().some((i) => i.name === 'Electricity')).toBe(false);

  await user.click(within(toast()).getByRole('button', { name: 'Undo' }));
  expect(screen.getByRole('button', { name: 'Electricity, 3.000 RSD' })).toBeInTheDocument();
});
