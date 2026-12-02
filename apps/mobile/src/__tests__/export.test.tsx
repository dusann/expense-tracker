// F6 through the router: Settings → Export sheet → workbook handed to the share sheet.
import { Stack } from 'expo-router';
import { fireEvent, renderRouter, screen, waitFor } from 'expo-router/testing-library';
import XLSX from 'xlsx-js-style';

import TabsLayout from '@/app/(tabs)/_layout';
import DashboardScreen from '@/app/(tabs)/dashboard';
import EntriesScreen from '@/app/(tabs)/entries';
import HomeScreen from '@/app/(tabs)/index';
import SettingsScreen from '@/app/(tabs)/settings';
import ExportScreen from '@/app/export';
import { ToastHost } from '@/components/ToastHost';
import { generateRecurring } from '@expense-tracker/core/db/recurring';
import { seedWithSamples } from '@expense-tracker/core/db/test-seed';
import { createTestDb } from '@expense-tracker/core/db/test-db';
import type { Db } from '@expense-tracker/core/db/types';
import type { ShareableFile } from '@/lib/shareFile';
import { periodKeyFor } from '@expense-tracker/core/lib/dates';
import { useUiStore } from '@expense-tracker/core/store/ui';

let mockDb: Db | undefined;
jest.mock('@expense-tracker/core/db/client', () => ({ getDb: () => mockDb }));
const mockShare = jest.fn<Promise<void>, [ShareableFile]>(async () => {});
jest.mock('@/lib/shareFile', () => ({ shareFile: (file: ShareableFile) => mockShare(file) }));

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
};

beforeEach(async () => {
  mockDb = await createTestDb();
  seedWithSamples(mockDb);
  generateRecurring(mockDb);
  mockShare.mockClear();
  useUiStore.setState({ toast: null });
});

it('exports this month as a workbook from Settings', async () => {
  await renderRouter(routes, { initialUrl: '/settings' });
  await fireEvent.press(screen.getByRole('button', { name: 'Export to Excel' }));

  const fileName = `expenses_${periodKeyFor(new Date(), 1)}.xlsx`;
  expect(await screen.findByLabelText(`File name ${fileName}`)).toBeOnTheScreen();
  await fireEvent.press(screen.getByRole('button', { name: 'Export and share' }));

  await waitFor(() => expect(mockShare).toHaveBeenCalledTimes(1));
  const file = mockShare.mock.calls[0]![0];
  expect(file.fileName).toBe(fileName);
  expect(file.mimeType).toBe('application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
  const wb = XLSX.read(file.bytes, { type: 'array' });
  expect(wb.SheetNames).toEqual(['Summary', 'Monthly', 'Entries']);
  expect(wb.Sheets.Summary!.B6).toMatchObject({ v: 14000 }); // the generated recurring items
  expect(await screen.findByText(`Exported ${fileName}`)).toBeOnTheScreen();
});

it('switches the file name for all time', async () => {
  await renderRouter(routes, { initialUrl: '/export' });
  await fireEvent.press(screen.getByRole('radio', { name: /^All time/ }));
  expect(
    screen.getByLabelText(/^File name expenses_\d{4}-\d{2}-\d{2}_\d{4}-\d{2}-\d{2}\.xlsx$/),
  ).toBeOnTheScreen();
});
