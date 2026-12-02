// F3 through the router: day sections with totals, group filter, delete + undo.
import { Stack } from 'expo-router';
import { act, fireEvent, renderRouter, screen } from 'expo-router/testing-library';

import TabsLayout from '@/app/(tabs)/_layout';
import DashboardScreen from '@/app/(tabs)/dashboard';
import EntriesScreen from '@/app/(tabs)/entries';
import HomeScreen from '@/app/(tabs)/index';
import SettingsScreen from '@/app/(tabs)/settings';
import AddExpenseScreen from '@/app/add';
import { ToastHost } from '@/components/ToastHost';
import { addExpense, listCategories } from '@expense-tracker/core/db/repository';
import { seedWithSamples } from '@expense-tracker/core/db/test-seed';
import { createTestDb } from '@expense-tracker/core/db/test-db';
import type { Db } from '@expense-tracker/core/db/types';
import { toLocalIso } from '@expense-tracker/core/lib/dates';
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

const daysAgo = (days: number, hour: number) => {
  const d = new Date();
  d.setDate(d.getDate() - days);
  d.setHours(hour, 0, 0, 0);
  return toLocalIso(d);
};

beforeEach(async () => {
  mockDb = await createTestDb();
  seedWithSamples(mockDb);
  useUiStore.setState({ toast: null });
  const cat = Object.fromEntries(listCategories(mockDb).map((c) => [c.name, c.id]));
  const add = (amount: number, name: string | null, spentAt: string, note: string) =>
    addExpense(mockDb!, {
      amountMinor: amount * 100,
      categoryId: name && cat[name],
      spentAt,
      note,
    });
  add(2340, 'Food', daysAgo(0, 14), 'Maxi');
  add(1150, 'Going Out', daysAgo(0, 12), 'Lunch');
  add(6800, 'Stuff/Gifts', daysAgo(1, 9), 'Birthday gift');
  add(380, null, daysAgo(1, 18), 'Kiosk');
});

const dayHeader = (label: string) => screen.getByRole('header', { name: label });

it('groups by day with day totals, newest first', async () => {
  await renderRouter(routes, { initialUrl: '/entries' });
  expect(dayHeader('Today, 3.490 RSD')).toBeOnTheScreen();
  expect(dayHeader('Yesterday, 7.180 RSD')).toBeOnTheScreen();
  const notes = screen.getAllByText(/Maxi|Lunch|Birthday gift|Kiosk/).map((t) => t.props.children);
  expect(notes).toEqual([
    expect.stringMatching(/^Maxi/),
    expect.stringMatching(/^Lunch/),
    expect.stringMatching(/^Kiosk/),
    expect.stringMatching(/^Birthday gift/),
  ]);
});

it('filters by group', async () => {
  await renderRouter(routes, { initialUrl: '/entries' });
  await fireEvent.press(screen.getByRole('button', { name: 'Going Out' }));
  expect(screen.queryByText(/^Maxi/)).toBeNull();
  expect(screen.getByText(/^Lunch/)).toBeOnTheScreen();
  expect(dayHeader('Today, 1.150 RSD')).toBeOnTheScreen();
});

it('deletes with undo, restoring the row and the day total', async () => {
  await renderRouter(routes, { initialUrl: '/entries' });
  const row = screen.getByRole('button', { name: /^Food, 2.340 RSD/ });
  await act(() => fireEvent(row, 'accessibilityAction', { nativeEvent: { actionName: 'delete' } }));

  expect(await screen.findByText('Expense deleted')).toBeOnTheScreen();
  expect(screen.queryByText(/^Maxi/)).toBeNull();
  expect(dayHeader('Today, 1.150 RSD')).toBeOnTheScreen();

  await fireEvent.press(screen.getByRole('button', { name: 'Undo' }));
  expect(screen.getByText(/^Maxi/)).toBeOnTheScreen();
  expect(dayHeader('Today, 3.490 RSD')).toBeOnTheScreen();
});
