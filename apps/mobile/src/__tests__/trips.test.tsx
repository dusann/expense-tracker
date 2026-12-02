// F9 through the router: start a trip, expenses are tagged by default, end it.
import { Stack } from 'expo-router';
import { fireEvent, renderRouter, screen } from 'expo-router/testing-library';

import TabsLayout from '@/app/(tabs)/_layout';
import DashboardScreen from '@/app/(tabs)/dashboard';
import EntriesScreen from '@/app/(tabs)/entries';
import HomeScreen from '@/app/(tabs)/index';
import SettingsScreen from '@/app/(tabs)/settings';
import AddExpenseScreen from '@/app/add';
import TripScreen from '@/app/trips/[id]';
import EditTripScreen from '@/app/trips/edit';
import TripsScreen from '@/app/trips/index';
import { ToastHost } from '@/components/ToastHost';
import { listExpenses } from '@expense-tracker/core/db/repository';
import { seedWithSamples } from '@expense-tracker/core/db/test-seed';
import { createTestDb } from '@expense-tracker/core/db/test-db';
import { getActiveTrip } from '@expense-tracker/core/db/trips';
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
  'trips/index': TripsScreen,
  'trips/edit': EditTripScreen,
  'trips/[id]': TripScreen,
};

const press = (name: string | RegExp) => fireEvent.press(screen.getByRole('button', { name }));

beforeEach(async () => {
  mockDb = await createTestDb();
  seedWithSamples(mockDb);
  useUiStore.setState({ toast: null, overTabs: true });
});

it('tags new expenses with the active trip and shows it on Home', async () => {
  await renderRouter(routes, { initialUrl: '/settings' });
  await press('Trips, None active');
  await press('Start a trip');
  await fireEvent.changeText(screen.getByLabelText('Name'), 'Greece 2026');
  await press('Start trip');
  expect(getActiveTrip(mockDb!)?.name).toBe('Greece 2026');

  await renderRouter(routes, { initialUrl: '/' });
  await press('Add expense');
  expect(screen.getByRole('switch', { name: 'Trip: Greece 2026' })).toBeChecked();
  for (const key of ['3', '2', '0', '0']) await press(key);
  await press('Going Out');
  await press('Save');

  expect(
    await screen.findByRole('button', { name: /^On a trip: Greece 2026, 3.200 RSD so far/ }),
  ).toBeOnTheScreen();
  expect(screen.getByRole('button', { name: /Spent this month: 3.200 RSD/ })).toBeOnTheScreen();
  expect(listExpenses(mockDb!, ALL_TIME)[0]?.tripName).toBe('Greece 2026');
});

it('can leave an expense off the trip, and ending the trip stops the default', async () => {
  await renderRouter(routes, { initialUrl: '/trips/edit' });
  await fireEvent.changeText(screen.getByLabelText('Name'), 'Greece 2026');
  await press('Start trip');

  await renderRouter(routes, { initialUrl: '/add' });
  await fireEvent.press(screen.getByRole('switch', { name: 'Trip: Greece 2026' }));
  for (const key of ['5', '0', '0']) await press(key);
  await press('Save');
  expect(listExpenses(mockDb!, ALL_TIME)[0]?.tripId).toBeNull();

  const trip = getActiveTrip(mockDb!)!;
  await renderRouter(routes, { initialUrl: `/trips/${trip.id}` });
  await press('End trip');
  expect(getActiveTrip(mockDb!)).toBeUndefined();

  await renderRouter(routes, { initialUrl: '/add' });
  expect(screen.queryByRole('switch', { name: /^Trip:/ })).toBeNull();
});
