// Home, Dashboard (Month and History) and Entries in Serbian (F11), and a live switch from English.
import { Stack } from 'expo-router';
import { act, fireEvent, renderRouter, screen } from 'expo-router/testing-library';

import TabsLayout from '@/app/(tabs)/_layout';
import DashboardScreen from '@/app/(tabs)/dashboard';
import EntriesScreen from '@/app/(tabs)/entries';
import HomeScreen from '@/app/(tabs)/index';
import SettingsScreen from '@/app/(tabs)/settings';
import AddExpenseScreen from '@/app/add';
import { setLanguage } from '@expense-tracker/core/db/language';
import { addExpense } from '@expense-tracker/core/db/repository';
import { seedWithSamples } from '@expense-tracker/core/db/test-seed';
import { createTestDb } from '@expense-tracker/core/db/test-db';
import type { Db } from '@expense-tracker/core/db/types';
import {
  formatPeriodLabel,
  periodKeyFor,
  periodRange,
  shiftPeriod,
  toLocalIso,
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
};

const thisMonth = periodKeyFor(new Date(), 1);
const lastMonth = shiftPeriod(thisMonth, -1);
const sr = 'sr-Latn-RS';
const daysAgo = (days: number) => {
  const d = new Date();
  d.setDate(d.getDate() - days);
  d.setHours(0, 0, 0, 0);
  return toLocalIso(d);
};

beforeEach(async () => {
  mockDb = await createTestDb();
  seedWithSamples(mockDb);
  useUiStore.setState({
    dashboardView: 'month',
    selectedPeriod: null,
    historyGroupId: null,
    historyRange: 'year',
    toast: null,
  });
  addExpense(mockDb, { amountMinor: 395_000, spentAt: daysAgo(0), note: 'Maxi' });
  addExpense(mockDb, { amountMinor: 120_000, spentAt: daysAgo(1), note: 'Kiosk' });
  addExpense(mockDb, {
    amountMinor: 1_000_000,
    spentAt: periodRange(lastMonth, 1).start,
    note: 'Big',
  });
});

it('shows Home in Serbian: headline, pills and the month', async () => {
  setLanguage(mockDb!, 'sr');
  await renderRouter(routes, { initialUrl: '/' });
  expect(screen.getByText('Potrošeno ovog meseca')).toBeOnTheScreen();
  expect(screen.getByText(/% manje nego u [a-z]+u$/)).toBeOnTheScreen();
  expect(screen.getByText(/ispod proseka/)).toBeOnTheScreen();
  // 'decembar 2026.': Intl's Serbian month name (lowercase) and year (with a period).
  const label = formatPeriodLabel(thisMonth, sr);
  expect(label).toMatch(/^[a-zčćšžđ]+ \d{4}\.$/);
  expect(screen.getByText(label)).toBeOnTheScreen();
  expect(screen.getByText('Nedavno')).toBeOnTheScreen();
  expect(screen.getByLabelText('Podrži aplikaciju')).toBeOnTheScreen();
});

it('shows the Dashboard month view in Serbian', async () => {
  setLanguage(mockDb!, 'sr');
  await renderRouter(routes, { initialUrl: '/dashboard' });
  expect(screen.getByText('Mesec')).toBeOnTheScreen();
  expect(screen.getByText('Dnevna potrošnja')).toBeOnTheScreen();
  expect(screen.getByText('Bez stalnih troškova')).toBeOnTheScreen();
  expect(screen.getByLabelText(/^Zbir [\d.]+ RSD$/)).toBeOnTheScreen();
  expect(screen.getByText('Bez kategorije')).toBeOnTheScreen();
});

it('shows History in Serbian: labels and the month list', async () => {
  setLanguage(mockDb!, 'sr');
  useUiStore.setState({ dashboardView: 'history' });
  await renderRouter(routes, { initialUrl: '/dashboard' });
  expect(screen.getByText('Mesečni prosek')).toBeOnTheScreen();
  expect(screen.getByText('Sve kategorije')).toBeOnTheScreen();
  expect(screen.getByText('Do sada')).toBeOnTheScreen();
  expect(
    screen.getByRole('button', {
      name: new RegExp(
        `^${formatPeriodLabel(thisMonth, sr)}, do sada, [\\d.]+ RSD, \\d+% manje nego prethodnog meseca$`,
      ),
    }),
  ).toBeOnTheScreen();
});

it('shows Entries in Serbian: day headers and the empty state', async () => {
  setLanguage(mockDb!, 'sr');
  await renderRouter(routes, { initialUrl: '/entries' });
  expect(screen.getByRole('header', { name: 'Unosi' })).toBeOnTheScreen();
  expect(screen.getByRole('header', { name: 'Danas, 3.950 RSD' })).toBeOnTheScreen();
  expect(screen.getByRole('header', { name: 'Juče, 1.200 RSD' })).toBeOnTheScreen();
  await fireEvent.press(screen.getByText('Going Out'));
  expect(screen.getByText('Još nema troškova u kategoriji Going Out.')).toBeOnTheScreen();
});

it('switches the language live', async () => {
  await renderRouter(routes, { initialUrl: '/' });
  expect(screen.getByText('Spent this month')).toBeOnTheScreen();
  await act(async () => setLanguage(mockDb!, 'sr'));
  expect(screen.getByText('Potrošeno ovog meseca')).toBeOnTheScreen();
  expect(screen.getByText(formatPeriodLabel(thisMonth, sr))).toBeOnTheScreen();
});
