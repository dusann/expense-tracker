import { categoryTree } from '@expense-tracker/core/db/categories';
import type { Db } from '@expense-tracker/core/db/types';
import { screen, waitFor, within } from '@testing-library/react';

import { renderApp, setupDb } from '@/test/renderApp';

let db: Db;
const groupNames = () =>
  categoryTree(db)
    .filter((g) => !g.archived)
    .map((g) => g.name);

beforeEach(async () => {
  db = await setupDb();
});

it('shows each category with its subcategories', () => {
  renderApp('/categories');
  expect(screen.getByRole('heading', { name: 'Manage categories' })).toBeInTheDocument();
  expect(screen.getByRole('button', { name: 'Recurring Expenses, 0 entries' })).toBeInTheDocument();
  expect(screen.getByRole('button', { name: 'Utilities' })).toBeInTheDocument();
  expect(screen.getByRole('button', { name: 'Add a subcategory to Going Out' })).toHaveTextContent(
    'Add subcategory',
  );
});

it('adds a category, refusing a duplicate name', async () => {
  const { user } = renderApp('/categories');
  await user.click(screen.getByRole('button', { name: 'Add category' }));
  const dialog = screen.getByRole('dialog', { name: 'New category' });
  const name = within(dialog).getByLabelText('Name');
  expect(name).toHaveFocus();
  await user.type(name, 'trips{Enter}');
  expect(
    within(dialog).getByText('There is already a category called “trips” here'),
  ).toBeInTheDocument();
  expect(name).toHaveAttribute('aria-invalid', 'true');

  await user.clear(name);
  await user.type(name, 'Pets');
  expect(within(dialog).queryByText(/already a category/)).not.toBeInTheDocument();
  await user.click(within(dialog).getByRole('radio', { name: 'Colour #D64545' }));
  await user.click(within(dialog).getByRole('button', { name: 'Save' }));

  expect(screen.getByRole('status')).toHaveTextContent('Saved Pets');
  expect(screen.getByRole('button', { name: 'Pets, 0 entries' })).toBeInTheDocument();
  expect(categoryTree(db).find((g) => g.name === 'Pets')?.color).toBe('#D64545');
});

it('adds a subcategory', async () => {
  const { user } = renderApp('/categories');
  await user.click(screen.getByRole('button', { name: 'Add a subcategory to Trips' }));
  const dialog = screen.getByRole('dialog', { name: 'New in Trips' });
  // Subcategories share their category's colour.
  expect(within(dialog).queryByRole('radiogroup')).not.toBeInTheDocument();
  await user.type(within(dialog).getByLabelText('Name'), 'Flights{Enter}');

  expect(screen.getByRole('button', { name: 'Flights' })).toBeInTheDocument();
  const trips = categoryTree(db).find((g) => g.name === 'Trips');
  expect(trips?.subcategories.map((s) => s.name)).toEqual(['Flights']);
});

it('renames and recolours a category', async () => {
  const { user } = renderApp('/categories');
  await user.click(screen.getByRole('button', { name: /^Going Out, / }));
  const dialog = screen.getByRole('dialog', { name: 'Edit category' });
  expect(within(dialog).getByRole('radio', { name: 'Colour #F08C3A' })).toBeChecked();
  const name = within(dialog).getByLabelText('Name');
  await user.clear(name);
  await user.type(name, 'Restaurants');
  await user.click(within(dialog).getByRole('radio', { name: 'Colour #3E7BD9' }));
  await user.click(within(dialog).getByRole('button', { name: 'Save' }));

  expect(screen.getByRole('button', { name: 'Restaurants, 0 entries' })).toBeInTheDocument();
  expect(categoryTree(db).find((g) => g.name === 'Restaurants')?.color).toBe('#3E7BD9');
});

it('reorders categories and subcategories with the move buttons', async () => {
  const { user } = renderApp('/categories');
  await user.click(screen.getByRole('button', { name: 'Move Trips up' }));
  expect(groupNames().slice(3, 5)).toEqual(['Trips', 'Stuff/Gifts']);
  await waitFor(() => expect(screen.getByRole('button', { name: 'Move Trips up' })).toHaveFocus());
  expect(screen.getByRole('button', { name: 'Move Recurring Expenses up' })).toBeDisabled();
  expect(screen.getByRole('button', { name: 'Move Other down' })).toBeDisabled();

  await user.click(screen.getByRole('button', { name: 'Move Utilities down' }));
  const recurring = categoryTree(db).find((g) => g.name === 'Recurring Expenses');
  expect(recurring?.subcategories.slice(0, 2).map((s) => s.name)).toEqual([
    'Transport',
    'Utilities',
  ]);
});

it('archives and unarchives a category', async () => {
  const { user } = renderApp('/categories');
  await user.click(screen.getByRole('button', { name: /^Trips, / }));
  let dialog = screen.getByRole('dialog', { name: 'Edit category' });
  await user.click(within(dialog).getByRole('switch', { name: /^Archived/ }));
  await user.click(within(dialog).getByRole('button', { name: 'Save' }));

  const archived = screen.getByRole('region', { name: 'Archived' });
  expect(
    within(archived).getByRole('button', { name: 'Trips, 0 entries, archived' }),
  ).toBeInTheDocument();
  expect(screen.queryByRole('button', { name: 'Move Trips up' })).not.toBeInTheDocument();
  expect(groupNames()).not.toContain('Trips');

  await user.click(screen.getByRole('button', { name: 'Trips, 0 entries, archived' }));
  dialog = screen.getByRole('dialog', { name: 'Edit category' });
  await user.click(within(dialog).getByRole('switch', { name: /^Archived/ }));
  await user.click(within(dialog).getByRole('button', { name: 'Save' }));
  expect(screen.getByRole('button', { name: 'Trips, 0 entries' })).toBeInTheDocument();
  expect(screen.queryByRole('region', { name: 'Archived' })).not.toBeInTheDocument();
  expect(groupNames()).toContain('Trips');
});
