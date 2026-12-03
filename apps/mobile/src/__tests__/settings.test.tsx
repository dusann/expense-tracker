// M7 through the router: categories, preferences, backup + restore, backup reminder.
import { Stack } from 'expo-router';
import { fireEvent, renderRouter, screen, waitFor } from 'expo-router/testing-library';
import { strFromU8 } from 'fflate';

import TabsLayout from '@/app/(tabs)/_layout';
import DashboardScreen from '@/app/(tabs)/dashboard';
import EntriesScreen from '@/app/(tabs)/entries';
import HomeScreen from '@/app/(tabs)/index';
import SettingsScreen from '@/app/(tabs)/settings';
import AddExpenseScreen from '@/app/add';
import EditCategoryScreen from '@/app/categories/edit';
import CategoriesScreen from '@/app/categories/index';
import { ToastHost } from '@/components/ToastHost';
import { categoryTree } from '@expense-tracker/core/db/categories';
import {
  addExpense,
  getCurrency,
  getMonthStartDay,
  getSetting,
} from '@expense-tracker/core/db/repository';
import { seedWithSamples } from '@expense-tracker/core/db/test-seed';
import { createTestDb } from '@expense-tracker/core/db/test-db';
import type { Db } from '@expense-tracker/core/db/types';
import { toLocalIso } from '@expense-tracker/core/lib/dates';
import type { PickedTextFile } from '@/lib/pickTextFile';
import type { ShareableFile } from '@/lib/shareFile';
import { useUiStore } from '@expense-tracker/core/store/ui';

let mockDb: Db | undefined;
jest.mock('@expense-tracker/core/db/client', () => ({ getDb: () => mockDb }));
const mockShare = jest.fn<Promise<void>, [ShareableFile]>(async () => {});
jest.mock('@/lib/shareFile', () => ({ shareFile: (f: ShareableFile) => mockShare(f) }));
let mockPicked: PickedTextFile | null = null;
jest.mock('@/lib/pickTextFile', () => ({ pickTextFile: async () => mockPicked }));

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
  'categories/index': CategoriesScreen,
  'categories/edit': EditCategoryScreen,
};

const press = (name: string | RegExp) => fireEvent.press(screen.getByRole('button', { name }));
const groupNames = () =>
  categoryTree(mockDb!)
    .filter((g) => !g.archived)
    .map((g) => g.name);

beforeEach(async () => {
  mockDb = await createTestDb();
  seedWithSamples(mockDb);
  mockShare.mockClear();
  mockPicked = null;
  useUiStore.setState({ toast: null, overTabs: true });
});

describe('Manage categories', () => {
  it('adds a group, refusing a duplicate name', async () => {
    await renderRouter(routes, { initialUrl: '/settings' });
    await press('Manage categories, 7 categories');
    await press('Add category');
    await fireEvent.changeText(screen.getByLabelText('Name'), 'trips');
    await press('Save');
    expect(screen.getByText('There is already a category called “trips” here')).toBeOnTheScreen();

    await fireEvent.changeText(screen.getByLabelText('Name'), 'Pets');
    await fireEvent.press(screen.getByRole('radio', { name: 'Colour #D64545' }));
    await press('Save');
    expect(await screen.findByRole('button', { name: 'Pets, 0 entries' })).toBeOnTheScreen();
    expect(categoryTree(mockDb!).find((g) => g.name === 'Pets')?.color).toBe('#D64545');
  });

  it('adds a subcategory and reorders groups', async () => {
    await renderRouter(routes, { initialUrl: '/categories' });
    await press('Add a subcategory to Trips');
    await fireEvent.changeText(screen.getByLabelText('Name'), 'Flights');
    await press('Save');
    expect(await screen.findByRole('button', { name: 'Flights' })).toBeOnTheScreen();

    await press('Move Trips up');
    expect(groupNames().slice(4, 6)).toEqual(['Trips', 'Stuff/Gifts']);
    expect(screen.getByRole('button', { name: 'Move Recurring Expenses up' })).toBeDisabled();
  });

  it('archives a group out of the Add sheet chips', async () => {
    await renderRouter(routes, { initialUrl: '/categories' });
    await press(/^Trips, /);
    await fireEvent.press(screen.getByRole('switch', { name: /^Archived/ }));
    await press('Save');
    expect(
      await screen.findByRole('button', { name: 'Trips, 0 entries, archived' }),
    ).toBeOnTheScreen();
    expect(groupNames()).not.toContain('Trips');
  });
});

describe('Preferences', () => {
  it('changes currency and month start day', async () => {
    await renderRouter(routes, { initialUrl: '/settings' });
    await press('Currency, RSD');
    await fireEvent.press(screen.getByRole('radio', { name: 'EUR, Euro' }));
    expect(getCurrency(mockDb!)).toBe('EUR');
    expect(
      await screen.findByText('Currency set to EUR. Amounts aren’t converted.'),
    ).toBeOnTheScreen();

    await press('Month starts on, Day 1');
    await fireEvent.press(screen.getByRole('radio', { name: 'Day 25' }));
    expect(getMonthStartDay(mockDb!)).toBe(25);
    expect(screen.getByRole('button', { name: 'Month starts on, Day 25' })).toBeOnTheScreen();
  });

  it('picks the category scanned receipts start in', async () => {
    await renderRouter(routes, { initialUrl: '/settings' });
    await press('Receipt category, Other');
    await fireEvent.press(screen.getByRole('radio', { name: 'Food' }));
    const food = categoryTree(mockDb!).find((g) => g.name === 'Food')!;
    expect(getSetting(mockDb!, 'receipt_category_id')).toBe(food.id);
    expect(screen.getByRole('button', { name: 'Receipt category, Food' })).toBeOnTheScreen();

    await press('Receipt category, Food');
    await fireEvent.press(screen.getByRole('radio', { name: 'Uncategorized' }));
    expect(getSetting(mockDb!, 'receipt_category_id')).toBe('');
    expect(
      screen.getByRole('button', { name: 'Receipt category, Uncategorized' }),
    ).toBeOnTheScreen();
  });
});

describe('Backup and restore', () => {
  it('backs up to a file and restores it after confirmation', async () => {
    addExpense(mockDb!, { amountMinor: 125000, note: 'Keep me' });
    await renderRouter(routes, { initialUrl: '/settings' });

    await press('Back up to file');
    await waitFor(() => expect(mockShare).toHaveBeenCalledTimes(1));
    const file = mockShare.mock.calls[0]![0];
    expect(file.fileName).toMatch(/^expense-tracker-backup_\d{4}-\d{2}-\d{2}\.json$/);
    expect(getSetting(mockDb!, 'last_backup_at')).not.toBeNull();

    // Lose the data, then restore the file.
    addExpense(mockDb!, { amountMinor: 99900, note: 'After the backup' });
    mockPicked = { name: file.fileName, text: strFromU8(file.bytes) };
    await press('Restore from backup');
    expect(
      await screen.findByText(/^Everything in the app is replaced by the backup from/),
    ).toBeOnTheScreen();
    await press('Replace all data');

    expect(await screen.findByText(/^Restored the backup from/)).toBeOnTheScreen();
    const notes = mockDb!.query.expenses
      .findMany()
      .sync()
      .map((e) => e.note);
    expect(notes).toContain('Keep me');
    expect(notes).not.toContain('After the backup');
  });

  it('refuses a file that is not a backup', async () => {
    await renderRouter(routes, { initialUrl: '/settings' });
    mockPicked = { name: 'notes.json', text: '{"hello":1}' };
    await press('Restore from backup');
    expect(
      await screen.findByText('Can’t restore: Not an Expense Tracker backup'),
    ).toBeOnTheScreen();
  });
});

describe('Backup reminder', () => {
  it('shows on Home after 30 days without a backup, and backs up when tapped', async () => {
    const old = new Date();
    old.setDate(old.getDate() - 40);
    addExpense(mockDb!, { amountMinor: 100, spentAt: toLocalIso(old) });
    await renderRouter(routes, { initialUrl: '/' });

    await press(/^Back up your data\. No backup yet/);
    await waitFor(() => expect(mockShare).toHaveBeenCalledTimes(1));
    expect(await screen.findByText(/^Backed up to /)).toBeOnTheScreen();
    expect(screen.queryByRole('button', { name: /^Back up your data/ })).toBeNull();
  });
});
