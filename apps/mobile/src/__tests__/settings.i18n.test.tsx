import { declineMonths } from '@expense-tracker/core/i18n';
// F11 in Settings, Trips and the Excel export: picking Srpski switches the app at once.
import { Stack } from 'expo-router';
import { fireEvent, renderRouter, screen, waitFor } from 'expo-router/testing-library';
import XLSX from 'xlsx-js-style';

import TabsLayout from '@/app/(tabs)/_layout';
import DashboardScreen from '@/app/(tabs)/dashboard';
import EntriesScreen from '@/app/(tabs)/entries';
import HomeScreen from '@/app/(tabs)/index';
import SettingsScreen from '@/app/(tabs)/settings';
import ExportScreen from '@/app/export';
import TripScreen from '@/app/trips/[id]';
import EditTripScreen from '@/app/trips/edit';
import TripsScreen from '@/app/trips/index';
import { ToastHost } from '@/components/ToastHost';
import type { ShareableFile } from '@/lib/shareFile';
import { getLanguage, setLanguage } from '@expense-tracker/core/db/language';
import { generateRecurring } from '@expense-tracker/core/db/recurring';
import { seedWithSamples } from '@expense-tracker/core/db/test-seed';
import { createTestDb } from '@expense-tracker/core/db/test-db';
import { startTrip } from '@expense-tracker/core/db/trips';
import type { Db } from '@expense-tracker/core/db/types';
import { formatSpan, toLocalIso } from '@expense-tracker/core/lib/dates';
import { useUiStore } from '@expense-tracker/core/store/ui';

let mockDb: Db | undefined;
jest.mock('@expense-tracker/core/db/client', () => ({ getDb: () => mockDb }));
const mockShare = jest.fn<Promise<void>, [ShareableFile]>(async () => {});
jest.mock('@/lib/shareFile', () => ({ shareFile: (f: ShareableFile) => mockShare(f) }));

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
  export: ExportScreen,
  'trips/index': TripsScreen,
  'trips/edit': EditTripScreen,
  'trips/[id]': TripScreen,
};

const press = (name: string | RegExp) => fireEvent.press(screen.getByRole('button', { name }));

beforeEach(async () => {
  mockDb = await createTestDb();
  seedWithSamples(mockDb);
  mockShare.mockClear();
  useUiStore.setState({ toast: null, overTabs: true });
});

it('switches Settings to Serbian at once and saves the language', async () => {
  await renderRouter(routes, { initialUrl: '/settings' });
  await press('Language, English');
  await fireEvent.press(screen.getByRole('radio', { name: 'Srpski' }));

  expect(getLanguage(mockDb!)).toBe('sr');
  expect(await screen.findAllByText('Podešavanja')).not.toHaveLength(0); // title and tab bar
  expect(screen.getByRole('button', { name: 'Jezik, Srpski' })).toBeOnTheScreen();
  expect(
    screen.getByRole('button', { name: 'Upravljanje kategorijama, 7 kategorija' }),
  ).toBeOnTheScreen();
  expect(screen.getByRole('button', { name: 'Putovanja, Nijedno aktivno' })).toBeOnTheScreen();

  // Currency descriptions follow the language too.
  await press('Valuta, RSD');
  expect(screen.getByRole('radio', { name: 'EUR, Evro' })).toBeOnTheScreen();
});

it('shows Trips in Serbian with Serbian dates', async () => {
  const started = new Date(2026, 6, 10, 9);
  startTrip(mockDb!, 'Grčka', started);
  setLanguage(mockDb!, 'sr');
  await renderRouter(routes, { initialUrl: '/trips' });

  expect(screen.getByRole('button', { name: 'Započni putovanje' })).toBeOnTheScreen();
  const span = formatSpan(toLocalIso(started), toLocalIso(new Date()), 'sr-Latn-RS');
  const start = span.split(' – ')[0]!;
  expect(start).toMatch(/^10\. jul/);
  expect(
    screen.getByText(`U toku · od ${declineMonths(start, 'gen')} · 0 unosa`),
  ).toBeOnTheScreen();
});

it('exports a Serbian workbook', async () => {
  generateRecurring(mockDb!);
  setLanguage(mockDb!, 'sr');
  await renderRouter(routes, { initialUrl: '/export' });

  expect(screen.getByText('Radna sveska sadrži')).toBeOnTheScreen();
  await press('Izvezi i podeli');
  await waitFor(() => expect(mockShare).toHaveBeenCalledTimes(1));
  const file = mockShare.mock.calls[0]![0];
  expect(file.fileName).toMatch(/^expenses_\d{4}-\d{2}\.xlsx$/);
  const wb = XLSX.read(file.bytes, { type: 'array' });
  expect(wb.SheetNames).toEqual(['Rezime', 'Po mesecima', 'Unosi']);
  expect(wb.Sheets.Rezime!.A1).toMatchObject({ v: 'Pregled troškova' });
  expect(wb.Sheets.Rezime!.B6).toMatchObject({ v: 14000 });
  expect(await screen.findByText(`Izvezeno: ${file.fileName}`)).toBeOnTheScreen();
});
