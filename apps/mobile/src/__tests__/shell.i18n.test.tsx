// The shell in Serbian: tab bar, the add sheet, the saved toast with Undo, a row's relative date,
// and a live language switch.
import { Stack } from 'expo-router';
import { act, fireEvent, renderRouter, screen } from 'expo-router/testing-library';

import TabsLayout from '@/app/(tabs)/_layout';
import DashboardScreen from '@/app/(tabs)/dashboard';
import EntriesScreen from '@/app/(tabs)/entries';
import HomeScreen from '@/app/(tabs)/index';
import SettingsScreen from '@/app/(tabs)/settings';
import AddExpenseScreen from '@/app/add';
import { ToastHost } from '@/components/ToastHost';
import { setLanguage } from '@expense-tracker/core/db/language';
import { listExpenses } from '@expense-tracker/core/db/repository';
import { seedWithSamples } from '@expense-tracker/core/db/test-seed';
import { createTestDb } from '@expense-tracker/core/db/test-db';
import type { Db } from '@expense-tracker/core/db/types';
import { ALL_TIME } from '@expense-tracker/core/lib/dates';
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
};

const press = (name: string) => fireEvent.press(screen.getByRole('button', { name }));

beforeEach(async () => {
  mockDb = await createTestDb();
  seedWithSamples(mockDb);
  useUiStore.setState({ toast: null, selectedPeriod: null });
});

it('adds an expense in Serbian', async () => {
  setLanguage(mockDb!, 'sr');
  await renderRouter(routes, { initialUrl: '/' });
  for (const name of ['Pregled', 'Analiza', 'Unosi', 'Podešavanja'])
    expect(screen.getByRole('tab', { name })).toBeOnTheScreen();

  await press('Dodaj trošak');
  expect(await screen.findByRole('header', { name: 'Novi trošak' })).toBeOnTheScreen();
  expect(screen.getByText('Kategorija · opciono')).toBeOnTheScreen();
  expect(screen.getByRole('button', { name: 'Sačuvaj' })).toBeDisabled();
  for (const key of ['1', '2', '5', '0']) await press(key);
  expect(screen.getByLabelText('Iznos 1.250 RSD')).toBeOnTheScreen();
  await press('Sačuvaj');

  expect(await screen.findByText('Sačuvano 1.250 RSD')).toBeOnTheScreen();
  // The new row on Home: uncategorized, dated "Danas, 14:05".
  expect(screen.getAllByText('Bez kategorije').length).toBeGreaterThan(0);
  expect(screen.getAllByText(/^Danas, \d{1,2}:\d{2}$/).length).toBeGreaterThan(0);

  await press('Poništi');
  expect(listExpenses(mockDb!, ALL_TIME)).toHaveLength(0);
});

it('switches the tab bar to Serbian live', async () => {
  await renderRouter(routes, { initialUrl: '/' });
  expect(screen.getByRole('tab', { name: 'Home' })).toBeOnTheScreen();
  expect(screen.getByRole('button', { name: 'Add expense' })).toBeOnTheScreen();

  await act(async () => setLanguage(mockDb!, 'sr'));
  expect(screen.getByRole('tab', { name: 'Pregled' })).toBeOnTheScreen();
  expect(screen.getByRole('tab', { name: 'Podešavanja' })).toBeOnTheScreen();
  expect(screen.getByRole('button', { name: 'Dodaj trošak' })).toBeOnTheScreen();
});
