// F4 / F7 through the router: Sum equals Home, group → filtered Entries, History → month.
import { Stack } from 'expo-router';
import { fireEvent, renderRouter, screen } from 'expo-router/testing-library';

import TabsLayout from '@/app/(tabs)/_layout';
import DashboardScreen from '@/app/(tabs)/dashboard';
import EntriesScreen from '@/app/(tabs)/entries';
import HomeScreen from '@/app/(tabs)/index';
import SettingsScreen from '@/app/(tabs)/settings';
import AddExpenseScreen from '@/app/add';
import BudgetScreen from '@/app/budget';
import { getBudget } from '@expense-tracker/core/db/budgets';
import { addExpense, listCategories } from '@expense-tracker/core/db/repository';
import { seedWithSamples } from '@expense-tracker/core/db/test-seed';
import { createTestDb } from '@expense-tracker/core/db/test-db';
import type { Db } from '@expense-tracker/core/db/types';
import {
  formatPeriodLabel,
  periodKeyFor,
  periodRange,
  shiftPeriod,
} from '@expense-tracker/core/lib/dates';
import { useUiStore } from '@expense-tracker/core/store/ui';

let mockDb: Db | undefined;
jest.mock('@expense-tracker/core/db/client', () => ({ getDb: () => mockDb }));

const routes = {
  _layout: () => <Stack screenOptions={{ headerShown: false }} />,
  '(tabs)/_layout': TabsLayout,
  '(tabs)/index': HomeScreen,
  '(tabs)/dashboard': DashboardScreen,
  '(tabs)/entries': EntriesScreen,
  '(tabs)/settings': SettingsScreen,
  add: AddExpenseScreen,
  budget: BudgetScreen,
};

const thisMonth = periodKeyFor(new Date(), 1);
const lastMonth = shiftPeriod(thisMonth, -1);
// The first second of a period is always in the past, so these dates are safe on any day.
const startOf = (key: string) => periodRange(key, 1).start;

beforeEach(async () => {
  mockDb = await createTestDb();
  seedWithSamples(mockDb);
  useUiStore.setState({
    dashboardView: 'month',
    selectedPeriod: null,
    historyGroupId: null,
    historyRange: 'year',
  });
  const cat = Object.fromEntries(listCategories(mockDb).map((c) => [c.name, c.id]));
  const add = (rsd: number, name: string | null, key: string, note: string) =>
    addExpense(mockDb!, {
      amountMinor: rsd * 100,
      categoryId: name && cat[name],
      spentAt: startOf(key),
      note,
    });
  add(3950, 'Food', thisMonth, 'Maxi');
  add(3000, 'Utilities', thisMonth, 'Electricity'); // subcategory → Recurring Expenses
  add(1150, 'Going Out', thisMonth, 'Lunch');
  add(400, null, thisMonth, 'Kiosk');
  add(10000, 'Food', lastMonth, 'Big shop');
});

it('shows groups with percentages and a Sum that equals the Home total', async () => {
  await renderRouter(routes, { initialUrl: '/dashboard' });
  expect(screen.getByLabelText('Sum 8.500 RSD')).toBeOnTheScreen();
  expect(screen.getByRole('button', { name: 'Food, 46%, 3.950 RSD' })).toBeOnTheScreen();
  expect(
    screen.getByRole('button', { name: 'Recurring Expenses, 35%, 3.000 RSD' }),
  ).toBeOnTheScreen();
  expect(screen.getByRole('button', { name: 'Going Out, 14%, 1.150 RSD' })).toBeOnTheScreen();
  expect(screen.getByText('Uncategorized')).toBeOnTheScreen(); // 5%, not a link

  await fireEvent.press(screen.getByRole('tab', { name: 'Home' }));
  expect(screen.getByRole('button', { name: /Spent this month: 8.500 RSD/ })).toBeOnTheScreen();
});

it('compares Home’s total with the 12-month average', async () => {
  await renderRouter(routes, { initialUrl: '/' });
  // Only last month has data before this one: average 10.000, this month 8.500 so far.
  expect(screen.getByText('15% below average')).toBeOnTheScreen();

  // The pill's tooltip has the whole comparison.
  const tip =
    'Average of the 12 months before: 10.000 RSD a month. This month so far: 8.500 RSD, 15% below.';
  await fireEvent.press(screen.getByRole('button', { name: tip }));
  expect(screen.getByText(tip, { includeHiddenElements: true })).toBeOnTheScreen();
});

it('sets a monthly budget on Home and shows how much of it is spent', async () => {
  await renderRouter(routes, { initialUrl: '/' });
  await fireEvent.press(screen.getByRole('button', { name: 'Set a monthly budget' }));
  await fireEvent.changeText(screen.getByLabelText('Budget each month'), '10000');
  await fireEvent.press(screen.getByRole('button', { name: 'Save' }));

  expect(getBudget(mockDb!, thisMonth)).toBe(1_000_000);
  expect(getBudget(mockDb!, lastMonth)).toBeNull(); // from this month on
  expect(
    screen.getByRole('button', { name: '85% of budget: 8.500 of 10.000 RSD, 1.500 RSD left' }),
  ).toBeOnTheScreen();

  // Lowered below what's spent: over budget. Then removed.
  await fireEvent.press(screen.getByRole('button', { name: /of budget/ }));
  await fireEvent.changeText(screen.getByLabelText('Budget each month'), '8000');
  await fireEvent.press(screen.getByRole('button', { name: 'Save' }));
  expect(
    screen.getByRole('button', { name: 'Over budget: 8.500 of 8.000 RSD, 500 RSD over' }),
  ).toBeOnTheScreen();
  await fireEvent.press(screen.getByRole('button', { name: /Over budget/ }));
  await fireEvent.press(screen.getByRole('button', { name: 'Remove budget' }));
  expect(screen.getByRole('button', { name: 'Set a monthly budget' })).toBeOnTheScreen();
});

it('opens Entries filtered to a tapped group (subcategories included)', async () => {
  await renderRouter(routes, { initialUrl: '/dashboard' });
  await fireEvent.press(screen.getByRole('button', { name: /^Recurring Expenses, / }));
  expect(await screen.findByText(/^Electricity/)).toBeOnTheScreen();
  expect(screen.queryByText(/^Maxi/)).toBeNull();
});

it('shows this year by default, January to now', async () => {
  await renderRouter(routes, { initialUrl: '/dashboard' });
  await fireEvent.press(screen.getByRole('tab', { name: 'History' }));
  const year = thisMonth.slice(0, 4);
  expect(screen.getByRole('button', { name: `Period: ${year}` })).toBeOnTheScreen();
  expect(
    screen.getByRole('button', { name: new RegExp(`^${formatPeriodLabel(`${year}-01`)}`) }),
  ).toBeOnTheScreen();
  expect(screen.queryByRole('button', { name: new RegExp(`${Number(year) - 1}, `) })).toBeNull();
});

it('lists all-time months with change, and opens a month', async () => {
  await renderRouter(routes, { initialUrl: '/dashboard' });
  await fireEvent.press(screen.getByRole('tab', { name: 'History' }));
  await fireEvent.press(screen.getByRole('button', { name: /^Period: / }));
  await fireEvent.press(screen.getByText('All time'));

  expect(screen.getByText('Monthly average')).toBeOnTheScreen();
  // Data starts last month, which is the only complete one: the average is its total.
  expect(screen.getByLabelText('All time, average 10.000 RSD')).toBeOnTheScreen();
  expect(screen.getAllByRole('button', { name: /, \d.*RSD/ })).toHaveLength(2);
  expect(
    screen.getByRole('button', {
      name: `${formatPeriodLabel(thisMonth)}, so far, 8.500 RSD, 15% less than the month before`,
    }),
  ).toBeOnTheScreen();

  await fireEvent.press(
    screen.getByRole('button', { name: new RegExp(`^${formatPeriodLabel(lastMonth)}, 10.000`) }),
  );
  expect(screen.getByRole('header', { name: formatPeriodLabel(lastMonth) })).toBeOnTheScreen();
  expect(screen.getByLabelText('Sum 10.000 RSD')).toBeOnTheScreen();
});

describe('empty states', () => {
  beforeEach(async () => {
    mockDb = await createTestDb();
    seedWithSamples(mockDb); // first launch: categories only, no expenses
  });

  it('renders Home, Dashboard and History with no data', async () => {
    await renderRouter(routes, { initialUrl: '/' });
    expect(screen.getByText('No expenses yet. Tap + to log one.')).toBeOnTheScreen();
    expect(screen.getByRole('button', { name: /Spent this month: 0 RSD/ })).toBeOnTheScreen();

    await fireEvent.press(screen.getByRole('tab', { name: 'Dashboard' }));
    expect(screen.getByText('No expenses this month.')).toBeOnTheScreen();
    expect(screen.getByLabelText('Sum 0 RSD')).toBeOnTheScreen();

    await fireEvent.press(screen.getByRole('tab', { name: 'History' }));
    expect(screen.getByLabelText(thisMonth.slice(0, 4))).toBeOnTheScreen(); // no average yet
    expect(screen.getByText('–')).toBeOnTheScreen();
  });
});
