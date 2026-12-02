// F11 in Serbian: Recurring expenses and Manage categories, and a live language switch.
import { Stack } from 'expo-router';
import { act, fireEvent, renderRouter, screen } from 'expo-router/testing-library';

import EditCategoryScreen from '@/app/categories/edit';
import CategoriesScreen from '@/app/categories/index';
import EditRecurringScreen from '@/app/recurring/edit';
import RecurringScreen from '@/app/recurring/index';
import { ToastHost } from '@/components/ToastHost';
import { getDb } from '@expense-tracker/core/db/client';
import { setLanguage } from '@expense-tracker/core/db/language';
import { generateRecurring, recurringOverview } from '@expense-tracker/core/db/recurring';
import { seedWithSamples } from '@expense-tracker/core/db/test-seed';
import { createTestDb } from '@expense-tracker/core/db/test-db';
import type { Db } from '@expense-tracker/core/db/types';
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
  'recurring/index': RecurringScreen,
  'recurring/edit': EditRecurringScreen,
  'categories/index': CategoriesScreen,
  'categories/edit': EditCategoryScreen,
};

const press = (name: string | RegExp) => fireEvent.press(screen.getByRole('button', { name }));

beforeEach(async () => {
  mockDb = await createTestDb();
  seedWithSamples(mockDb);
  generateRecurring(mockDb);
  useUiStore.setState({ toast: null, overTabs: false });
});

describe('Recurring expenses in Serbian', () => {
  beforeEach(() => setLanguage(mockDb!, 'sr'));

  it('lists the template with the monthly total and tags', async () => {
    await renderRouter(routes, { initialUrl: '/recurring' });
    expect(await screen.findByRole('header', { name: 'Stalni troškovi' })).toBeOnTheScreen();
    expect(screen.getByText('Dodaje se automatski 1. dana svakog meseca')).toBeOnTheScreen();
    expect(screen.getByText('RSD / mesečno')).toBeOnTheScreen();
    expect(
      screen.getByText('Računa se u kategoriji Recurring Expenses · 6 aktivnih, 1 pauziran'),
    ).toBeOnTheScreen();
    expect(screen.getByRole('button', { name: 'Electricity, 3.000 RSD' })).toBeOnTheScreen();
    expect(screen.getByRole('button', { name: 'Gym, pauzirano' })).toHaveTextContent(/Pauzirano/);
    expect(screen.getByRole('button', { name: 'Tax, iznos se menja' })).toHaveTextContent(
      /Promenljivo/,
    );
  });

  it('adds a recurring expense through the sheet', async () => {
    await renderRouter(routes, { initialUrl: '/recurring' });
    await press('Dodaj stalni trošak');
    expect(await screen.findByRole('header', { name: 'Novi stalni trošak' })).toBeOnTheScreen();
    expect(screen.getByText('Iznos svakog meseca')).toBeOnTheScreen();
    expect(screen.getByRole('tab', { name: 'Fiksni iznos' })).toBeOnTheScreen();
    expect(screen.getByRole('switch', { name: /^Dodaj i za / })).toBeOnTheScreen();
    expect(screen.getByText(/^Inače počinje 1\. [a-z]+a$/)).toBeOnTheScreen();

    await fireEvent.changeText(screen.getByLabelText('Naziv'), 'Netflix');
    await fireEvent.changeText(screen.getByLabelText('Iznos svakog meseca'), '1200');
    await press('Sačuvaj');

    expect(await screen.findByText('Dodato: Netflix')).toBeOnTheScreen();
    expect(screen.getByRole('button', { name: 'Netflix, 1.200 RSD' })).toBeOnTheScreen();
    expect(
      recurringOverview(mockDb!)
        .categories.flatMap((c) => c.items)
        .some((i) => i.name === 'Netflix'),
    ).toBe(true);
  });
});

describe('Manage categories in Serbian', () => {
  beforeEach(() => setLanguage(mockDb!, 'sr'));

  it('adds a category and refuses a duplicate name', async () => {
    await renderRouter(routes, { initialUrl: '/categories' });
    expect(
      await screen.findByRole('header', { name: 'Upravljanje kategorijama' }),
    ).toBeOnTheScreen();
    expect(screen.getByRole('button', { name: /^Recurring Expenses, \d+ unos/ })).toBeOnTheScreen();
    expect(screen.getByRole('button', { name: 'Dodaj potkategoriju u Trips' })).toBeOnTheScreen();

    await press('Dodaj kategoriju');
    expect(await screen.findByRole('header', { name: 'Nova kategorija' })).toBeOnTheScreen();
    await fireEvent.changeText(screen.getByLabelText('Naziv'), 'trips');
    await press('Sačuvaj');
    expect(screen.getByText('Ovde već postoji kategorija „trips“')).toBeOnTheScreen();
  });
});

it('switches to Serbian while the screen is open', async () => {
  await renderRouter(routes, { initialUrl: '/recurring' });
  expect(await screen.findByRole('header', { name: 'Recurring expenses' })).toBeOnTheScreen();
  expect(screen.getByText('Added automatically on the 1st of every month')).toBeOnTheScreen();

  await act(async () => setLanguage(getDb(), 'sr'));
  expect(screen.getByRole('header', { name: 'Stalni troškovi' })).toBeOnTheScreen();
  expect(screen.getByText('Dodaje se automatski 1. dana svakog meseca')).toBeOnTheScreen();
  expect(screen.getByRole('button', { name: 'Dodaj stalni trošak' })).toBeOnTheScreen();
});
