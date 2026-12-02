import { addExpense, listCategories, listGroups } from '@expense-tracker/core/db/repository';
import type { Db } from '@expense-tracker/core/db/types';
import { formatDayHeader, periodKeyFor, shiftPeriod } from '@expense-tracker/core/lib/dates';
import { screen, within } from '@testing-library/react';

import { renderApp, setupDb } from '@/test/renderApp';

let db: Db;
// Last month is entirely in the past, so the test days never fall in the future or another month.
const lastMonth = shiftPeriod(periodKeyFor(new Date(), 1), -1);
const day = (n: number) => `${lastMonth}-${String(n).padStart(2, '0')}`;
const at = (n: number, hour: number) => `${day(n)}T${String(hour).padStart(2, '0')}:00:00`;
const header = (n: number, total: string) =>
  screen.getByRole('heading', { name: `${formatDayHeader(day(n), new Date())}, ${total} RSD` });
/** Row labels in display order (each list item: the row, then its delete button). */
const rowLabels = () =>
  screen
    .getAllByRole('listitem')
    .map((li) => within(li).getAllByRole('button')[0]!.getAttribute('aria-label'));

beforeEach(async () => {
  db = await setupDb();
  const cat = Object.fromEntries(listCategories(db).map((c) => [c.name, c.id]));
  const add = (rsd: number, name: string | null, spentAt: string, note: string) =>
    addExpense(db, { amountMinor: rsd * 100, categoryId: name && cat[name], spentAt, note });
  add(2340, 'Food/Home', at(10, 14), 'Maxi');
  add(1150, 'Going Out', at(10, 12), 'Lunch');
  add(6800, 'Stuff/Gifts', at(9, 9), 'Birthday gift');
  add(380, null, at(9, 18), 'Kiosk');
});

const groupId = (name: string) => listGroups(db).find((g) => g.name === name)!.id;

it('groups expenses by day with day totals, newest first', () => {
  renderApp('/entries');
  expect(header(10, '3.490')).toBeInTheDocument();
  expect(header(9, '7.180')).toBeInTheDocument();
  expect(rowLabels()).toEqual([
    expect.stringMatching(/^Food\/Home, 2.340 RSD, Maxi · /),
    expect.stringMatching(/^Going Out, 1.150 RSD, Lunch · /),
    expect.stringMatching(/^Uncategorized, 380 RSD, Kiosk · /),
    expect.stringMatching(/^Stuff\/Gifts, 6.800 RSD, Birthday gift · /),
  ]);
});

it('lists every month, not only the selected one', () => {
  const earlier = `${shiftPeriod(lastMonth, -3)}-15T10:00:00`;
  addExpense(db, { amountMinor: 50000, categoryId: null, spentAt: earlier, note: 'Old' });
  renderApp('/entries');
  expect(screen.getAllByRole('listitem')).toHaveLength(5);
  expect(rowLabels()[4]).toMatch(/^Uncategorized, 500 RSD, Old · /);
});

it('says when there are no expenses yet', async () => {
  await setupDb();
  renderApp('/entries');
  expect(
    screen.getByText('No expenses yet. Press N or Add expense to log one.'),
  ).toBeInTheDocument();
});

it('filters by category with the chips', async () => {
  const { user } = renderApp('/entries');
  const chips = screen.getByRole('group', { name: 'Filter by category' });
  await user.click(within(chips).getByRole('button', { name: 'Going Out' }));

  expect(within(chips).getByRole('button', { name: 'Going Out' })).toHaveAttribute(
    'aria-pressed',
    'true',
  );
  expect(rowLabels()).toEqual([expect.stringMatching(/^Going Out, 1.150 RSD/)]);
  expect(header(10, '1.150')).toBeInTheDocument();

  // Clicking the selected chip again (or All) shows everything.
  await user.click(within(chips).getByRole('button', { name: 'Going Out' }));
  expect(rowLabels()).toHaveLength(4);
  expect(within(chips).getByRole('button', { name: 'All' })).toHaveAttribute(
    'aria-pressed',
    'true',
  );
});

it('opens filtered from ?group= (the Overview link)', () => {
  renderApp(`/entries?group=${groupId('Stuff/Gifts')}`);
  expect(
    within(screen.getByRole('group', { name: 'Filter by category' })).getByRole('button', {
      name: 'Stuff/Gifts',
    }),
  ).toHaveAttribute('aria-pressed', 'true');
  expect(rowLabels()).toEqual([expect.stringMatching(/^Stuff\/Gifts, 6.800 RSD/)]);
  expect(header(9, '6.800')).toBeInTheDocument();
});

it('says when a category has no expenses', () => {
  renderApp(`/entries?group=${groupId('Trips')}`);
  expect(screen.getByText('No Trips expenses yet.')).toBeInTheDocument();
});

it('deletes with Undo, restoring the row and the day total', async () => {
  const { user } = renderApp('/entries');
  await user.click(screen.getByRole('button', { name: 'Delete Food/Home, 2.340 RSD' }));

  expect(screen.getByRole('status')).toHaveTextContent('Expense deleted');
  expect(rowLabels()).toHaveLength(3);
  expect(header(10, '1.150')).toBeInTheDocument();

  await user.click(within(screen.getByRole('status')).getByRole('button', { name: 'Undo' }));
  expect(rowLabels()).toHaveLength(4);
  expect(header(10, '3.490')).toBeInTheDocument();
});

it('opens the expense dialog when a row is clicked', async () => {
  const { user } = renderApp('/entries');
  await user.click(screen.getByRole('button', { name: /^Going Out, 1.150 RSD/ }));
  const dialog = screen.getByRole('dialog', { name: 'Edit expense' });
  expect(within(dialog).getByLabelText('Note')).toHaveValue('Lunch');
});

it('loads a large month page by page', async () => {
  for (let i = 0; i < 150; i++)
    addExpense(db, { amountMinor: 100, spentAt: at(20, 10), note: `#${i}` });
  const { user } = renderApp('/entries');
  expect(rowLabels()).toHaveLength(100);
  // The day total covers the whole day, loaded or not.
  expect(header(20, '150')).toBeInTheDocument();

  await user.click(screen.getByRole('button', { name: 'Show more' }));
  expect(rowLabels()).toHaveLength(154);
  expect(screen.queryByRole('button', { name: 'Show more' })).toBeNull();
});
