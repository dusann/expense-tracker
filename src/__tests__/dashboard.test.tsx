// F4 / F7 through the router: Sum equals Home, group → filtered Entries, History → month.
import { Stack } from 'expo-router';
import { fireEvent, renderRouter, screen } from 'expo-router/testing-library';

import TabsLayout from '@/app/(tabs)/_layout';
import DashboardScreen from '@/app/(tabs)/dashboard';
import EntriesScreen from '@/app/(tabs)/entries';
import HomeScreen from '@/app/(tabs)/index';
import SettingsScreen from '@/app/(tabs)/settings';
import AddExpenseScreen from '@/app/add';
import { addExpense, listCategories } from '@/db/repository';
import { seedIfEmpty } from '@/db/seed';
import { createTestDb } from '@/db/test-db';
import type { Db } from '@/db/types';
import { formatPeriodLabel, periodKeyFor, periodRange, shiftPeriod } from '@/lib/dates';
import { useUiStore } from '@/store/ui';

let mockDb: Db | undefined;
jest.mock('@/db/client', () => ({ getDb: () => mockDb }));

const routes = {
  _layout: () => <Stack screenOptions={{ headerShown: false }} />,
  '(tabs)/_layout': TabsLayout,
  '(tabs)/index': HomeScreen,
  '(tabs)/dashboard': DashboardScreen,
  '(tabs)/entries': EntriesScreen,
  '(tabs)/settings': SettingsScreen,
  add: AddExpenseScreen,
};

const thisMonth = periodKeyFor(new Date(), 1);
const lastMonth = shiftPeriod(thisMonth, -1);
// The first second of a period is always in the past, so these dates are safe on any day.
const startOf = (key: string) => periodRange(key, 1).start;

beforeEach(async () => {
  mockDb = await createTestDb();
  seedIfEmpty(mockDb);
  useUiStore.setState({ dashboardView: 'month', selectedPeriod: null, historyGroupId: null });
  const cat = Object.fromEntries(listCategories(mockDb).map((c) => [c.name, c.id]));
  const add = (rsd: number, name: string | null, key: string, note: string) =>
    addExpense(mockDb!, {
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

it('shows groups with percentages and a Sum that equals the Home total', async () => {
  await renderRouter(routes, { initialUrl: '/dashboard' });
  expect(screen.getByLabelText('Sum 8.500 RSD')).toBeOnTheScreen();
  expect(screen.getByRole('button', { name: 'Food/Home, 46%, 3.950 RSD' })).toBeOnTheScreen();
  expect(
    screen.getByRole('button', { name: 'Recurring Expenses, 35%, 3.000 RSD' }),
  ).toBeOnTheScreen();
  expect(screen.getByRole('button', { name: 'Going Out, 14%, 1.150 RSD' })).toBeOnTheScreen();
  expect(screen.getByText('Uncategorized')).toBeOnTheScreen(); // 5%, not a link

  await fireEvent.press(screen.getByRole('tab', { name: 'Home' }));
  expect(screen.getByRole('button', { name: /Spent this month: 8.500 RSD/ })).toBeOnTheScreen();
});

it('opens Entries filtered to a tapped group (subcategories included)', async () => {
  await renderRouter(routes, { initialUrl: '/dashboard' });
  await fireEvent.press(screen.getByRole('button', { name: /^Recurring Expenses, / }));
  expect(await screen.findByText(/^Electricity/)).toBeOnTheScreen();
  expect(screen.queryByText(/^Maxi/)).toBeNull();
});

it('lists history months with change, and opens a month', async () => {
  await renderRouter(routes, { initialUrl: '/dashboard' });
  await fireEvent.press(screen.getByRole('tab', { name: 'History' }));

  expect(screen.getByText('Monthly average')).toBeOnTheScreen();
  // Only last month is complete: the average is its total.
  expect(screen.getByLabelText('Last 12 months, average 10.000 RSD')).toBeOnTheScreen();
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
    seedIfEmpty(mockDb); // first launch: categories only, no expenses
  });

  it('renders Home, Dashboard and History with no data', async () => {
    await renderRouter(routes, { initialUrl: '/' });
    expect(screen.getByText('No expenses yet. Tap Add expense to log one.')).toBeOnTheScreen();
    expect(screen.getByRole('button', { name: /Spent this month: 0 RSD/ })).toBeOnTheScreen();

    await fireEvent.press(screen.getByRole('tab', { name: 'Dashboard' }));
    expect(screen.getByText('No expenses this month.')).toBeOnTheScreen();
    expect(screen.getByLabelText('Sum 0 RSD')).toBeOnTheScreen();

    await fireEvent.press(screen.getByRole('tab', { name: 'History' }));
    expect(screen.getByLabelText('Last 12 months')).toBeOnTheScreen(); // no average yet
    expect(screen.getByText('–')).toBeOnTheScreen();
  });
});
