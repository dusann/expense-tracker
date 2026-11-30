// F8 through the router: Settings → Recurring screen, add / pause / delete + undo, Home card.
import { Stack } from 'expo-router';
import { fireEvent, renderRouter, screen } from 'expo-router/testing-library';

import TabsLayout from '@/app/(tabs)/_layout';
import DashboardScreen from '@/app/(tabs)/dashboard';
import EntriesScreen from '@/app/(tabs)/entries';
import HomeScreen from '@/app/(tabs)/index';
import SettingsScreen from '@/app/(tabs)/settings';
import AddExpenseScreen from '@/app/add';
import EditRecurringScreen from '@/app/recurring/edit';
import RecurringScreen from '@/app/recurring/index';
import { shouldShowRecurringCard } from '@/components/RecurringCard';
import { ToastHost } from '@/components/ToastHost';
import { generatedSummary, generateRecurring, recurringOverview } from '@/db/recurring';
import { seedIfEmpty } from '@/db/seed';
import { createTestDb } from '@/db/test-db';
import type { Db } from '@/db/types';
import { periodKeyFor } from '@/lib/dates';
import { useUiStore } from '@/store/ui';

let mockDb: Db | undefined;
jest.mock('@/db/client', () => ({ getDb: () => mockDb }));

function TestRoot() {
  return (
    <>
      <Stack screenOptions={{ headerShown: false }} />
      <ToastHost />
    </>
  );
}

const routes = {
  _layout: TestRoot,
  '(tabs)/_layout': TabsLayout,
  '(tabs)/index': HomeScreen,
  '(tabs)/dashboard': DashboardScreen,
  '(tabs)/entries': EntriesScreen,
  '(tabs)/settings': SettingsScreen,
  add: AddExpenseScreen,
  'recurring/index': RecurringScreen,
  'recurring/edit': EditRecurringScreen,
};

const press = (name: string | RegExp) => fireEvent.press(screen.getByRole('button', { name }));
const items = () => recurringOverview(mockDb!).categories.flatMap((c) => c.items);

beforeEach(async () => {
  mockDb = await createTestDb();
  seedIfEmpty(mockDb);
  generateRecurring(mockDb);
  useUiStore.setState({ toast: null, overTabs: true });
});

it('opens the template from Settings, grouped by category', async () => {
  await renderRouter(routes, { initialUrl: '/settings' });
  await press('Recurring expenses, 14.000 / mo');

  expect(
    await screen.findByText('Added automatically on the 1st of every month'),
  ).toBeOnTheScreen();
  expect(
    screen.getByText('Counted under Recurring Expenses · 6 active, 1 paused'),
  ).toBeOnTheScreen();
  expect(screen.getByRole('button', { name: 'Electricity, 3.000 RSD' })).toBeOnTheScreen();
  expect(screen.getByRole('button', { name: 'Car maintenance, amount varies' })).toBeOnTheScreen();
  expect(screen.getByRole('button', { name: 'Gym, paused' })).toBeOnTheScreen();
});

it('adds an item that also counts this month', async () => {
  await renderRouter(routes, { initialUrl: '/recurring' });
  await press('Add recurring expense');
  expect(await screen.findByRole('header', { name: 'New recurring expense' })).toBeOnTheScreen();
  expect(screen.getByRole('button', { name: 'Save' })).toBeDisabled();

  await fireEvent.changeText(screen.getByLabelText('Name'), 'Netflix');
  await fireEvent.changeText(screen.getByLabelText('Amount each month'), '1200');
  await fireEvent.press(screen.getByRole('switch', { name: /^Also add to / }));
  await press('Save');

  expect(await screen.findByText('Added Netflix')).toBeOnTheScreen();
  expect(screen.getByRole('button', { name: 'Netflix, 1.200 RSD' })).toBeOnTheScreen();
  const summary = generatedSummary(mockDb!, periodKeyFor(new Date(), 1));
  expect(summary.addedMinor).toBe(1_520_000); // 14.000 + 1.200
});

it('saves a varies item without an amount', async () => {
  await renderRouter(routes, { initialUrl: '/recurring/edit' });
  await fireEvent.changeText(screen.getByLabelText('Name'), 'Water');
  await fireEvent.press(screen.getByRole('tab', { name: 'Varies' }));
  await press('Save');
  expect(items().find((i) => i.name === 'Water')?.defaultAmountMinor).toBeNull();
});

it('pauses an item from the edit sheet', async () => {
  await renderRouter(routes, { initialUrl: '/recurring' });
  await press('Fuel, 6.000 RSD');
  expect(await screen.findByRole('header', { name: 'Edit recurring expense' })).toBeOnTheScreen();
  await fireEvent.press(screen.getByRole('switch', { name: /^Paused/ }));
  await press('Save');
  expect(await screen.findByRole('button', { name: 'Fuel, paused' })).toBeOnTheScreen();
});

it('deletes an item with undo', async () => {
  await renderRouter(routes, { initialUrl: '/recurring' });
  await press('Electricity, 3.000 RSD');
  await press('Delete recurring expense');
  expect(await screen.findByText('Deleted Electricity')).toBeOnTheScreen();
  expect(screen.queryByRole('button', { name: 'Electricity, 3.000 RSD' })).toBeNull();

  await press('Undo');
  expect(screen.getByRole('button', { name: 'Electricity, 3.000 RSD' })).toBeOnTheScreen();
});

it('shows the Home card with entries that need an amount, and fills one in', async () => {
  await renderRouter(routes, { initialUrl: '/' });
  expect(
    screen.getByRole('button', {
      name: 'Recurring expenses added, 14.000 RSD · 2 need an amount',
    }),
  ).toBeOnTheScreen();

  await press('Tax needs an amount');
  for (const key of ['4', '2', '0', '0']) await press(key);
  await press('Save');
  expect(
    await screen.findByRole('button', {
      name: 'Recurring expenses added, 18.200 RSD · 1 needs an amount',
    }),
  ).toBeOnTheScreen();
});

describe('shouldShowRecurringCard', () => {
  const summary = (count: number, missing: number) => ({
    count,
    addedMinor: 0,
    needsAmount: Array.from({ length: missing }, (_, i) => ({
      id: String(i),
      note: null,
      categoryName: null,
    })),
  });

  it('shows during the first week, then only while something needs an amount', () => {
    expect(shouldShowRecurringCard(summary(6, 0), 0)).toBe(true);
    expect(shouldShowRecurringCard(summary(6, 0), 6)).toBe(true);
    expect(shouldShowRecurringCard(summary(6, 0), 7)).toBe(false);
    expect(shouldShowRecurringCard(summary(6, 1), 20)).toBe(true);
    expect(shouldShowRecurringCard(summary(0, 0), 0)).toBe(false);
  });
});
