import { addExpense, listCategories, listGroups } from '@expense-tracker/core/db/repository';
import type { Db } from '@expense-tracker/core/db/types';
import {
  formatPeriodLabel,
  periodKeyFor,
  periodRange,
  shiftPeriod,
} from '@expense-tracker/core/lib/dates';
import { useUiStore } from '@expense-tracker/core/store/ui';
import { screen, within } from '@testing-library/react';

import { renderApp, setupDb } from '@/test/renderApp';

let db: Db;
const thisMonth = periodKeyFor(new Date(), 1);
const lastMonth = shiftPeriod(thisMonth, -1);
const year = thisMonth.slice(0, 4);
// The first second of a period is always in the past, so these dates are safe on any day.
const startOf = (key: string) => periodRange(key, 1).start;
/** The month list's rows, newest first. */
const months = () => screen.getAllByRole('listitem').map((li) => within(li).getByRole('button'));

beforeEach(async () => {
  db = await setupDb();
  useUiStore.setState({ historyRange: 'year' });
  const cat = Object.fromEntries(listCategories(db).map((c) => [c.name, c.id]));
  const add = (rsd: number, name: string | null, key: string, note: string) =>
    addExpense(db, {
      amountMinor: rsd * 100,
      categoryId: name && cat[name],
      spentAt: startOf(key),
      note,
    });
  add(3950, 'Food/Home', thisMonth, 'Maxi');
  add(3000, 'Utilities', thisMonth, 'Electricity'); // subcategory → Recurring Expenses
  add(1150, 'Going Out', thisMonth, 'Lunch');
  add(400, null, thisMonth, 'Kiosk');
  add(10000, 'Food/Home', lastMonth, 'Big shop');
});

it('shows this year from January, newest month first', () => {
  renderApp('/history');
  expect(
    within(screen.getByRole('group', { name: 'Period' })).getByRole('button', {
      name: `This year (${year})`,
    }),
  ).toHaveAttribute('aria-pressed', 'true');
  const labels = months().map((b) => b.getAttribute('aria-label'));
  expect(labels).toHaveLength(Number(thisMonth.slice(5, 7)));
  expect(labels[0]).toMatch(new RegExp(`^${formatPeriodLabel(thisMonth)}, so far, 8.500 RSD`));
  expect(labels[labels.length - 1]).toMatch(new RegExp(`^${formatPeriodLabel(`${year}-01`)}, `));
  expect(screen.queryByRole('button', { name: new RegExp(`${Number(year) - 1}, `) })).toBeNull();
});

it('lists all-time months with change and the average', async () => {
  const { user } = renderApp('/history');
  await user.click(screen.getByRole('button', { name: 'All time' }));

  expect(screen.getByText('Monthly average')).toBeInTheDocument();
  // Data starts last month, the only complete one: the average is its total.
  expect(screen.getByRole('img', { name: 'All time, average 10.000 RSD' })).toBeInTheDocument();
  expect(months()).toHaveLength(2);
  expect(
    screen.getByRole('button', {
      name: `${formatPeriodLabel(thisMonth)}, so far, 8.500 RSD, 15% less than the month before`,
    }),
  ).toBeInTheDocument();
  expect(
    screen.getByRole('button', { name: `${formatPeriodLabel(lastMonth)}, 10.000 RSD` }),
  ).toBeInTheDocument();
});

it('filters by category', async () => {
  const { user } = renderApp('/history');
  await user.click(screen.getByRole('button', { name: 'All time' }));
  await user.selectOptions(screen.getByLabelText('Category'), 'Recurring Expenses');

  // Utilities rolls up into Recurring Expenses; it has no complete month, so the running one counts.
  expect(useUiStore.getState().historyGroupId).toBe(
    listGroups(db).find((g) => g.name === 'Recurring Expenses')!.id,
  );
  expect(screen.getByRole('img', { name: 'All time, average 3.000 RSD' })).toBeInTheDocument();
  expect(
    screen.getByRole('button', { name: `${formatPeriodLabel(thisMonth)}, so far, 3.000 RSD` }),
  ).toBeInTheDocument();

  await user.selectOptions(screen.getByLabelText('Category'), 'All categories');
  expect(useUiStore.getState().historyGroupId).toBeNull();
  expect(screen.getByRole('img', { name: 'All time, average 10.000 RSD' })).toBeInTheDocument();
});

it('opens a month on Overview', async () => {
  const { user } = renderApp('/history');
  await user.click(
    screen.getByRole('button', { name: new RegExp(`^${formatPeriodLabel(lastMonth)}, 10.000`) }),
  );
  expect(screen.getByRole('heading', { level: 1, name: 'Overview' })).toBeInTheDocument();
  expect(screen.getByRole('heading', { name: formatPeriodLabel(lastMonth) })).toBeInTheDocument();
  expect(useUiStore.getState().selectedPeriod).toBe(lastMonth);
});

it('shows a dash without data', async () => {
  db = await setupDb(); // categories only, no expenses
  renderApp('/history');
  expect(screen.getByText('–')).toBeInTheDocument();
  expect(screen.getByRole('img', { name: year })).toBeInTheDocument();
});
