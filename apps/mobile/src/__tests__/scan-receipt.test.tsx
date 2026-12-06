// F12 end to end through the router: Home → camera button → scan a receipt QR → Add sheet filled in →
// Save remembers the shop's category; scanning the same receipt again is caught.
import { Stack } from 'expo-router';
import { act, fireEvent, renderRouter, screen } from 'expo-router/testing-library';
import { BackHandler, Dimensions, Platform, StyleSheet } from 'react-native';

import { unstable_settings } from '@/app/_layout';
import TabsLayout from '@/app/(tabs)/_layout';
import HomeScreen from '@/app/(tabs)/index';
import AddExpenseScreen from '@/app/add';
import ScanScreen from '@/app/scan';
import { ToastHost } from '@/components/ToastHost';
import { setLanguage } from '@expense-tracker/core/db/language';
import {
  findReceiptExpense,
  rememberShopCategory,
  setReceiptDefaultCategory,
  shopCategory,
} from '@expense-tracker/core/db/receipts';
import { listCategories, listExpenses } from '@expense-tracker/core/db/repository';
import { seedWithSamples } from '@expense-tracker/core/db/test-seed';
import { createTestDb } from '@expense-tracker/core/db/test-db';
import type { Db } from '@expense-tracker/core/db/types';
import { ALL_TIME } from '@expense-tracker/core/lib/dates';
import { receiptUrl } from '@expense-tracker/core/receipts/testReceipt';
import { useUiStore } from '@expense-tracker/core/store/ui';

let mockDb: Db | undefined;
jest.mock('@expense-tracker/core/db/client', () => ({ getDb: () => mockDb }));

// The camera: a plain View; the test "shows" it a QR code by calling its onBarcodeScanned.
let mockScan: ((result: { data: string }) => void) | undefined;
jest.mock('expo-camera', () => {
  const { View } = jest.requireActual('react-native');
  return {
    useCameraPermissions: () => [{ granted: true }, jest.fn()],
    CameraView: ({ onBarcodeScanned }: { onBarcodeScanned: (r: { data: string }) => void }) => {
      mockScan = onBarcodeScanned;
      return <View />;
    },
  };
});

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
  add: AddExpenseScreen,
  scan: ScanScreen,
};

// The real root layout's anchor, on the test root (the real one waits for fonts and the database).
const anchoredRoutes = { ...routes, _layout: { default: TestRoot, unstable_settings } };

const rememberShop = (categoryId: string) => rememberShopCategory(mockDb!, 'ABCD1234', categoryId);

const press = (name: string) => fireEvent.press(screen.getByRole('button', { name }));
const issued = new Date();
issued.setHours(9, 15, 0, 0);
const receipt = receiptUrl({ issued, total: 1234_5600 }); // 1.234,56 RSD

async function scan(text: string, label = 'Scan receipt') {
  await press(label);
  await act(async () => mockScan!({ data: text }));
}

beforeEach(async () => {
  mockDb = await createTestDb();
  seedWithSamples(mockDb);
  useUiStore.setState({ toast: null, selectedPeriod: null });
});

it('adds a scanned receipt and pre-selects the shop category next time', async () => {
  await renderRouter(routes, { initialUrl: '/' });
  await scan(receipt);

  expect(await screen.findByRole('header', { name: 'New expense' })).toBeOnTheScreen();
  expect(screen.getByLabelText('Amount 1.234,56 RSD')).toBeOnTheScreen();
  expect(screen.getByText(/^From receipt · Today, 0?9:15/)).toBeOnTheScreen();
  // An unknown shop starts in Other, the default receipt category.
  expect(screen.getByRole('button', { name: 'Other', selected: true })).toBeOnTheScreen();
  await press('Food');
  await press('Save');

  expect(await screen.findByText('Saved 1.234,56 RSD')).toBeOnTheScreen();
  const food = listCategories(mockDb!).find((c) => c.name === 'Food')!;
  expect(listExpenses(mockDb!, ALL_TIME)).toMatchObject([
    { amountMinor: 123456, categoryId: food.id, spentAt: expect.stringMatching(/T09:15:00$/) },
  ]);
  expect(shopCategory(mockDb!, 'ABCD1234')).toBe(food.id);

  // Another receipt from the same shop: Food is already selected.
  await scan(receiptUrl({ issued, total: 500_0000, totalCounter: 4712 }));
  expect(await screen.findByLabelText('Amount 500 RSD')).toBeOnTheScreen();
  expect(screen.getByRole('button', { name: 'Food', selected: true })).toBeOnTheScreen();
});

it('starts an unknown shop in the receipt category chosen in Settings', async () => {
  const home = listCategories(mockDb!).find((c) => c.name === 'Home')!;
  setReceiptDefaultCategory(mockDb!, home.id);
  await renderRouter(routes, { initialUrl: '/' });
  await scan(receipt);
  expect(await screen.findByRole('button', { name: 'Home', selected: true })).toBeOnTheScreen();
});

it('draws the scan frame almost as wide as the screen', async () => {
  // A 412 × 915 pt phone: the width less 16 pt a side.
  const dimensions = jest
    .spyOn(Dimensions, 'get')
    .mockReturnValue({ width: 412, height: 915, scale: 2, fontScale: 1 });
  await renderRouter(routes, { initialUrl: '/scan' });
  const frame = StyleSheet.flatten(screen.getByTestId('scan-frame').props.style);
  expect(frame).toMatchObject({ width: 380, height: 380 });
  dimensions.mockRestore();
});

it('catches a receipt that was already added and opens it instead', async () => {
  await renderRouter(routes, { initialUrl: '/' });
  await scan(receipt);
  await press('Save');
  await screen.findByText('Saved 1.234,56 RSD');

  await scan(receipt);
  expect(
    await screen.findByText(/^This receipt is already added \(Today, 0?9:15/),
  ).toBeOnTheScreen();
  expect(screen.queryByRole('button', { name: 'Save' })).toBeNull();
  await press('Open');
  expect(await screen.findByRole('header', { name: 'Edit expense' })).toBeOnTheScreen();
  expect(listExpenses(mockDb!, ALL_TIME)).toHaveLength(1);
});

it('explains a QR code that is not a fiscal receipt and keeps scanning', async () => {
  await renderRouter(routes, { initialUrl: '/' });
  await scan('https://example.com');
  expect(screen.getByText(/isn’t from a fiscal receipt/)).toBeOnTheScreen();

  await act(async () => mockScan!({ data: receipt }));
  expect(await screen.findByLabelText('Amount 1.234,56 RSD')).toBeOnTheScreen();
});

it('shows the receipt line in Serbian', async () => {
  setLanguage(mockDb!, 'sr');
  await renderRouter(routes, { initialUrl: '/' });
  await scan(receipt, 'Skeniraj račun');
  expect(await screen.findByText('Sa računa · Danas, 09:15')).toBeOnTheScreen();
});

describe('quick scan from the home-screen widget (F14)', () => {
  const exitApp = jest.spyOn(BackHandler, 'exitApp').mockImplementation(() => {});
  const os = Platform.OS;
  afterEach(() => {
    exitApp.mockClear();
    Platform.OS = os;
  });

  /** Cold start at the widget's link, then the camera sees `text`. */
  async function quickScan(text: string) {
    await renderRouter(anchoredRoutes, { initialUrl: '/scan?quick=1' });
    await act(async () => mockScan!({ data: text }));
  }

  const radio = (name: string, checked?: boolean) =>
    screen.getByRole('radio', checked === undefined ? { name } : { name, checked });
  const added = () => screen.findByText('Receipt added');

  it('saves the receipt at once, and Close leaves the app on Android', async () => {
    Platform.OS = 'android';
    await quickScan(receipt);

    expect(await added()).toBeOnTheScreen();
    expect(screen.getByLabelText('1.234,56 RSD')).toBeOnTheScreen();
    expect(screen.getByText(/^Today, 0?9:15/)).toBeOnTheScreen();
    expect(radio('Other', true)).toBeOnTheScreen();
    expect(screen.getByText('Other this month: 1.234,56 RSD')).toBeOnTheScreen();
    const other = listCategories(mockDb!).find((c) => c.name === 'Other')!;
    expect(listExpenses(mockDb!, ALL_TIME)).toMatchObject([
      { amountMinor: 123456, categoryId: other.id },
    ]);
    // The default isn't remembered for the shop: nobody chose it.
    expect(shopCategory(mockDb!, 'ABCD1234')).toBeNull();

    await press('Close');
    expect(exitApp).toHaveBeenCalledTimes(1);
  });

  it('uses the shop category remembered from an earlier scan', async () => {
    const food = listCategories(mockDb!).find((c) => c.name === 'Food')!;
    rememberShop(food.id);
    await quickScan(receipt);
    await added();
    expect(radio('Food', true)).toBeOnTheScreen();
  });

  it('changes the category with a tap, and remembers it for the shop', async () => {
    await quickScan(receipt);
    await added();
    const byName = (name: string) => listCategories(mockDb!).find((c) => c.name === name)!;

    await fireEvent.press(radio('Home'));
    expect(radio('Home', true)).toBeOnTheScreen();
    expect(radio('Other', false)).toBeOnTheScreen();
    expect(screen.getByText('Home this month: 1.234,56 RSD')).toBeOnTheScreen();
    expect(listExpenses(mockDb!, ALL_TIME)[0]!.categoryId).toBe(byName('Home').id);
    expect(shopCategory(mockDb!, 'ABCD1234')).toBe(byName('Home').id);

    // Tapping the selected one again: Uncategorized, and no month line.
    await fireEvent.press(radio('Home'));
    expect(listExpenses(mockDb!, ALL_TIME)[0]!.categoryId).toBeNull();
    expect(screen.queryByRole('radio', { checked: true })).toBeNull();
    expect(screen.queryByText(/this month/)).toBeNull();
  });

  it('Scan another receipt keeps this one and opens the camera again', async () => {
    await quickScan(receipt);
    await added();
    await press('Scan another receipt');
    expect(screen.getByText('Point the camera at the QR code on the receipt')).toBeOnTheScreen();
    expect(listExpenses(mockDb!, ALL_TIME)).toHaveLength(1);

    await act(async () =>
      mockScan!({ data: receiptUrl({ issued, total: 500_0000, totalCounter: 4712 }) }),
    );
    expect(await screen.findByLabelText('500 RSD')).toBeOnTheScreen();
    expect(screen.getByText('Other this month: 1.734,56 RSD')).toBeOnTheScreen();
    expect(listExpenses(mockDb!, ALL_TIME)).toHaveLength(2);
  });

  it('Edit opens the saved expense', async () => {
    await quickScan(receipt);
    await added();
    await press('Edit');
    expect(await screen.findByRole('header', { name: 'Edit expense' })).toBeOnTheScreen();
    expect(screen.getByLabelText('Amount 1.234,56 RSD')).toBeOnTheScreen();
  });

  it('Undo removes it and scans again', async () => {
    await quickScan(receipt);
    await added();
    await press('Undo');
    expect(listExpenses(mockDb!, ALL_TIME)).toHaveLength(0);
    expect(findReceiptExpense(mockDb!, 'ABCD1234-WXYZ9876-4711')).toBeNull();
    expect(screen.getByText('Point the camera at the QR code on the receipt')).toBeOnTheScreen();

    await act(async () => mockScan!({ data: receipt }));
    expect(await added()).toBeOnTheScreen();
    expect(listExpenses(mockDb!, ALL_TIME)).toHaveLength(1);
  });

  it('catches a receipt that was already added and saves nothing', async () => {
    await quickScan(receipt);
    await added();
    await press('Scan another receipt');
    await act(async () => mockScan!({ data: receipt }));
    expect(
      await screen.findByText(/^This receipt is already added \(Today, 0?9:15/),
    ).toBeOnTheScreen();
    expect(listExpenses(mockDb!, ALL_TIME)).toHaveLength(1);
    await press('Open');
    expect(await screen.findByRole('header', { name: 'Edit expense' })).toBeOnTheScreen();
  });

  it('a non-fiscal QR code is explained and nothing is saved', async () => {
    await quickScan('https://example.com');
    expect(screen.getByText(/isn’t from a fiscal receipt/)).toBeOnTheScreen();
    expect(listExpenses(mockDb!, ALL_TIME)).toHaveLength(0);
  });
});

describe('a widget link that cold-starts the app', () => {
  it('opens the Add sheet over Home, and closing it shows Home', async () => {
    await renderRouter(anchoredRoutes, { initialUrl: '/add' });
    expect(await screen.findByRole('header', { name: 'New expense' })).toBeOnTheScreen();
    await press('Close');
    expect(await screen.findByRole('button', { name: 'Scan receipt' })).toBeOnTheScreen();
    expect(screen.queryByRole('header', { name: 'New expense' })).toBeNull();
  });
});
