import { fireEvent, renderRouter, screen } from 'expo-router/testing-library';

import TabsLayout from '@/app/(tabs)/_layout';
import DashboardScreen from '@/app/(tabs)/dashboard';
import EntriesScreen from '@/app/(tabs)/entries';
import HomeScreen from '@/app/(tabs)/index';
import SettingsScreen from '@/app/(tabs)/settings';
import { seedWithSamples } from '@expense-tracker/core/db/test-seed';
import { createTestDb } from '@expense-tracker/core/db/test-db';
import type { Db } from '@expense-tracker/core/db/types';

// Screens read the app database; give them a seeded in-memory one (the native module is absent in Jest).
let mockDb: Db | undefined;
jest.mock('@expense-tracker/core/db/client', () => ({ getDb: () => mockDb }));

beforeAll(async () => {
  mockDb = await createTestDb();
  seedWithSamples(mockDb);
});

const routes = {
  '(tabs)/_layout': TabsLayout,
  '(tabs)/index': HomeScreen,
  '(tabs)/dashboard': DashboardScreen,
  '(tabs)/entries': EntriesScreen,
  '(tabs)/settings': SettingsScreen,
};

describe('TabBar', () => {
  it('shows the four tabs and switches screens', async () => {
    await renderRouter(routes, { initialUrl: '/' });

    expect(screen.getByText('Spent this month')).toBeOnTheScreen();
    expect(screen.getByText('RSD')).toBeOnTheScreen();
    for (const label of ['Home', 'Dashboard', 'Entries', 'Settings']) {
      expect(screen.getByRole('tab', { name: label })).toBeOnTheScreen();
    }

    await fireEvent.press(screen.getByRole('tab', { name: 'Entries' }));
    expect(await screen.findByRole('header', { name: 'Entries' })).toBeOnTheScreen();
    expect(screen.getByRole('tab', { name: 'Entries' })).toBeSelected();
  });
});
