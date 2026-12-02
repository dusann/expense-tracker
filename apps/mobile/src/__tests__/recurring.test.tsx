// F8 through the router: Settings → Recurring screen, add / pause / delete + undo, Home hint.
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
import PendingRecurringScreen from '@/app/recurring/pending';
import { ToastHost } from '@/components/ToastHost';
import {
  generatedSummary,
  generateRecurring,
  recurringOverview,
} from '@expense-tracker/core/db/recurring';
import { seedWithSamples } from '@expense-tracker/core/db/test-seed';
import { createTestDb } from '@expense-tracker/core/db/test-db';
import type { Db } from '@expense-tracker/core/db/types';
import { periodKeyFor } from '@expense-tracker/core/lib/dates';
import { useUiStore } from '@expense-tracker/core/store/ui';

let mockDb: Db | undefined;
jest.mock('@expense-tracker/core/db/client', () => ({ getDb: () => mockDb }));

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
  'recurring/pending': PendingRecurringScreen,
};

const press = (name: string | RegExp) => fireEvent.press(screen.getByRole('button', { name }));
const items = () => recurringOverview(mockDb!).categories.flatMap((c) => c.items);

beforeEach(async () => {
  mockDb = await createTestDb();
  seedWithSamples(mockDb);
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

it('shows a Home hint while entries need an amount, and fills them in from its sheet', async () => {
  await renderRouter(routes, { initialUrl: '/' });
  await press('2 recurring need an amount');
  expect(await screen.findByRole('header', { name: 'Needs an amount' })).toBeOnTheScreen();

  await press('Tax, add amount');
  for (const key of ['4', '2', '0', '0']) await press(key);
  await press('Save');
  expect(
    await screen.findByRole('button', { name: '1 recurring needs an amount' }),
  ).toBeOnTheScreen();

  await press('1 recurring needs an amount');
  await press(/, add amount$/);
  for (const key of ['9', '0', '0']) await press(key);
  await press('Save');
  expect(await screen.findByText('Spent this month')).toBeOnTheScreen();
  expect(screen.queryByRole('button', { name: /recurring needs? an amount/ })).toBeNull();
});

it('links from the sheet to the Recurring screen', async () => {
  await renderRouter(routes, { initialUrl: '/recurring/pending' });
  await fireEvent.press(screen.getByRole('link', { name: 'All recurring expenses' }));
  expect(
    await screen.findByText('Added automatically on the 1st of every month'),
  ).toBeOnTheScreen();
});
