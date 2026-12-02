// F1/F2 end to end through the router: Home → Add sheet → keypad → Save → Home + Undo toast.
import { Stack } from 'expo-router';
import { fireEvent, renderRouter, screen } from 'expo-router/testing-library';

import TabsLayout from '@/app/(tabs)/_layout';
import DashboardScreen from '@/app/(tabs)/dashboard';
import EntriesScreen from '@/app/(tabs)/entries';
import HomeScreen from '@/app/(tabs)/index';
import SettingsScreen from '@/app/(tabs)/settings';
import AddExpenseScreen from '@/app/add';
import SupportScreen from '@/app/support';
import { ToastHost } from '@/components/ToastHost';
import { listExpenses } from '@expense-tracker/core/db/repository';
import { seedWithSamples } from '@expense-tracker/core/db/test-seed';
import { createTestDb } from '@expense-tracker/core/db/test-db';
import type { Db } from '@expense-tracker/core/db/types';
import { periodKeyFor, periodRange } from '@expense-tracker/core/lib/dates';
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
  support: SupportScreen,
};

const press = (name: string) => fireEvent.press(screen.getByRole('button', { name }));
const thisMonth = () => periodRange(periodKeyFor(new Date(), 1), 1);

beforeEach(async () => {
  mockDb = await createTestDb();
  seedWithSamples(mockDb);
  useUiStore.setState({ toast: null, selectedPeriod: null });
});

it('saves 1.250 RSD in four keypad taps and can undo it', async () => {
  await renderRouter(routes, { initialUrl: '/' });
  expect(screen.getByRole('button', { name: /Spent this month: 0 RSD/ })).toBeOnTheScreen();

  await press('Add expense');
  expect(await screen.findByRole('header', { name: 'New expense' })).toBeOnTheScreen();
  expect(screen.getByRole('button', { name: 'Save' })).toBeDisabled();

  for (const key of ['1', '2', '5', '0']) await press(key);
  expect(screen.getByLabelText('Amount 1.250 RSD')).toBeOnTheScreen();
  await press('Food');
  await press('Save');

  expect(await screen.findByText('Saved 1.250 RSD')).toBeOnTheScreen();
  expect(screen.getByRole('button', { name: /Spent this month: 1.250 RSD/ })).toBeOnTheScreen();
  expect(listExpenses(mockDb!, thisMonth())).toMatchObject([
    { amountMinor: 125000, categoryName: 'Food' },
  ]);

  await press('Undo');
  expect(screen.getByRole('button', { name: /Spent this month: 0 RSD/ })).toBeOnTheScreen();
  expect(listExpenses(mockDb!, thisMonth())).toHaveLength(0);
});

it('edits and deletes an entry from Home, with undo', async () => {
  await renderRouter(routes, { initialUrl: '/' });
  await press('Add expense');
  for (const key of ['4', '5', '0']) await press(key);
  await press('Save');

  await press('Uncategorized, 450 RSD, ' + screen.getByText(/^Today, /).props.children);
  expect(await screen.findByRole('header', { name: 'Edit expense' })).toBeOnTheScreen();
  expect(screen.getByLabelText('Amount 450 RSD')).toBeOnTheScreen();

  await press('Delete expense');
  expect(await screen.findByText('Expense deleted')).toBeOnTheScreen();
  expect(screen.getByRole('button', { name: /Spent this month: 0 RSD/ })).toBeOnTheScreen();

  await press('Undo');
  expect(screen.getByRole('button', { name: /Spent this month: 450 RSD/ })).toBeOnTheScreen();
});

it('shows the Account placeholder and the Support sheet on Home', async () => {
  await renderRouter(routes, { initialUrl: '/' });
  await press('Account');
  expect(await screen.findByText('Accounts are coming later')).toBeOnTheScreen();

  await press('Support the app');
  expect(await screen.findByRole('header', { name: 'Support the app' })).toBeOnTheScreen();
  expect(screen.getByLabelText('NBS IPS QR code: donate 200 RSD')).toBeOnTheScreen();
  expect(screen.getByText('160-5400101500515-24')).toBeOnTheScreen();
  expect(screen.getByText('200 RSD')).toBeOnTheScreen();
});
