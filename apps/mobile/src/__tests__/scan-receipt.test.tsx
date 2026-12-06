// F12/F14 end to end through the router: a scanned receipt QR is saved at once and the success screen
// shows it, from the app's camera button (Back to app) or from the home-screen widget (Open app).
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

// The camera: a plain View; the test "shows" it a QR code by calling its onBarcodeScanned. Take a
// photo: takePictureAsync gives a file, scanFromURLAsync returns the QR codes "in" it.
let mockScan: ((result: { data: string }) => void) | undefined;
const mockTakePicture = jest.fn(async () => ({ uri: 'file:///cache/photo.jpg' }));
const mockScanPhoto = jest.fn(async (): Promise<{ data: string }[]> => []);
jest.mock('expo-camera', () => {
  const { useImperativeHandle } = jest.requireActual('react');
  const { View } = jest.requireActual('react-native');
  return {
    useCameraPermissions: () => [{ granted: true }, jest.fn()],
    scanFromURLAsync: () => mockScanPhoto(),
    CameraView: ({
      onBarcodeScanned,
      ref,
    }: {
      onBarcodeScanned: (r: { data: string }) => void;
      ref: unknown;
    }) => {
      mockScan = onBarcodeScanned;
      useImperativeHandle(ref, () => ({ takePictureAsync: mockTakePicture }));
      return <View />;
    },
  };
});
const mockDeleteFile = jest.fn();
jest.mock('expo-file-system', () => ({
  File: function File(this: { delete: () => void }, uri: string) {
    this.delete = () => mockDeleteFile(uri);
  },
}));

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

/** The success screen's category button ("Category: Food. Change"). */
const category = (name: string) =>
  screen.getByRole('button', { name: `Category: ${name}. Change` });
/** Opens the category list and picks `name`. */
async function pickCategory(current: string, name: string) {
  await fireEvent.press(category(current));
  await fireEvent.press(screen.getByRole('radio', { name }));
}
const added = () => screen.findByText('Receipt added');
const byName = (name: string) => listCategories(mockDb!).find((c) => c.name === name)!;

const exitApp = jest.spyOn(BackHandler, 'exitApp').mockImplementation(() => {});
const os = Platform.OS;
afterEach(() => {
  exitApp.mockClear();
  Platform.OS = os;
});

describe('scanning from the app', () => {
  it('saves the receipt at once, and Back to app returns to Home', async () => {
    await renderRouter(routes, { initialUrl: '/' });
    await scan(receipt);

    expect(await added()).toBeOnTheScreen();
    expect(screen.getByLabelText('1.234,56 RSD')).toBeOnTheScreen();
    expect(screen.getByText(/^Today, 0?9:15/)).toBeOnTheScreen();
    // An unknown shop goes to Other, the default receipt category, which isn't remembered for it.
    expect(category('Other')).toBeOnTheScreen();
    expect(listExpenses(mockDb!, ALL_TIME)).toMatchObject([
      {
        amountMinor: 123456,
        categoryId: byName('Other').id,
        spentAt: expect.stringMatching(/T09:15:00$/),
      },
    ]);
    expect(shopCategory(mockDb!, 'ABCD1234')).toBeNull();
    expect(screen.queryByRole('button', { name: 'Open app' })).toBeNull();

    await press('Back to app');
    expect(screen.queryByText('Receipt added')).toBeNull();
    expect(screen.getByRole('button', { name: 'Scan receipt' })).toBeOnTheScreen();
  });

  it('offers only Back to app: no Open app, no Close', async () => {
    Platform.OS = 'android';
    await renderRouter(routes, { initialUrl: '/' });
    await scan(receipt);
    await added();
    expect(screen.queryByRole('button', { name: 'Open app' })).toBeNull();
    expect(screen.queryByRole('button', { name: 'Close' })).toBeNull();
    await press('Back to app');
    expect(exitApp).not.toHaveBeenCalled();
  });

  it('remembers a category picked for the shop and uses it next time', async () => {
    await renderRouter(routes, { initialUrl: '/' });
    await scan(receipt);
    await added();
    await pickCategory('Other', 'Food');
    expect(shopCategory(mockDb!, 'ABCD1234')).toBe(byName('Food').id);

    await press('Scan another receipt');
    await act(async () =>
      mockScan!({ data: receiptUrl({ issued, total: 500_0000, totalCounter: 4712 }) }),
    );
    expect(await screen.findByLabelText('500 RSD')).toBeOnTheScreen();
    expect(category('Food')).toBeOnTheScreen();
  });

  it('puts an unknown shop in the receipt category chosen in Settings', async () => {
    setReceiptDefaultCategory(mockDb!, byName('Home').id);
    await renderRouter(routes, { initialUrl: '/' });
    await scan(receipt);
    await added();
    expect(category('Home')).toBeOnTheScreen();
  });

  it('catches a receipt that was already added and opens it instead', async () => {
    await renderRouter(routes, { initialUrl: '/' });
    await scan(receipt);
    await added();
    await press('Back to app');

    await scan(receipt);
    expect(
      await screen.findByText(/^This receipt is already added \(Today, 0?9:15/),
    ).toBeOnTheScreen();
    expect(listExpenses(mockDb!, ALL_TIME)).toHaveLength(1);
    await press('Open');
    expect(await screen.findByRole('header', { name: 'Edit expense' })).toBeOnTheScreen();
  });

  it('explains a QR code that is not a fiscal receipt and keeps scanning', async () => {
    await renderRouter(routes, { initialUrl: '/' });
    await scan('https://example.com');
    expect(screen.getByText(/isn’t from a fiscal receipt/)).toBeOnTheScreen();
    expect(listExpenses(mockDb!, ALL_TIME)).toHaveLength(0);

    await act(async () => mockScan!({ data: receipt }));
    expect(await added()).toBeOnTheScreen();
  });

  it('shows the success screen in Serbian', async () => {
    setLanguage(mockDb!, 'sr');
    await renderRouter(routes, { initialUrl: '/' });
    await scan(receipt, 'Skeniraj račun');
    expect(await screen.findByText('Račun je dodat')).toBeOnTheScreen();
    expect(screen.getByText('Danas, 09:15')).toBeOnTheScreen();
    expect(screen.getByRole('button', { name: 'Nazad u aplikaciju' })).toBeOnTheScreen();
  });
});

describe('a receipt the camera can’t read', () => {
  // One character changed: a fiscal QR whose checksum doesn't match, like a misread.
  const at = receipt.indexOf('vl=') + 30;
  const misread = receipt.slice(0, at) + (receipt[at] === 'A' ? 'B' : 'A') + receipt.slice(at + 1);

  it('offers tips and a photo after a misread, and reads the receipt from the photo', async () => {
    await renderRouter(routes, { initialUrl: '/' });
    await scan(misread);
    expect(screen.getByText(/^Couldn’t read this receipt/)).toBeOnTheScreen();

    mockScanPhoto.mockResolvedValueOnce([{ data: 'https://example.com' }, { data: receipt }]);
    await press('Take a photo');
    expect(await added()).toBeOnTheScreen();
    expect(listExpenses(mockDb!, ALL_TIME)).toHaveLength(1);
    expect(mockDeleteFile).toHaveBeenCalledWith('file:///cache/photo.jpg');
  });

  it('says so when the photo has no QR code, and keeps scanning', async () => {
    await renderRouter(routes, { initialUrl: '/' });
    await scan(misread);
    mockScanPhoto.mockResolvedValueOnce([]);
    await press('Take a photo');
    expect(await screen.findByText(/^No QR code found in this photo/)).toBeOnTheScreen();

    await act(async () => mockScan!({ data: receipt }));
    expect(await added()).toBeOnTheScreen();
  });

  it('offers help after a few seconds without a receipt', async () => {
    jest.useFakeTimers();
    try {
      await renderRouter(routes, { initialUrl: '/scan' });
      expect(screen.queryByRole('button', { name: 'Take a photo' })).toBeNull();
      await act(async () => jest.advanceTimersByTime(8000));
      expect(screen.getByText(/^Hard to read\?/)).toBeOnTheScreen();
      expect(screen.getByRole('button', { name: 'Take a photo' })).toBeOnTheScreen();
    } finally {
      jest.useRealTimers();
    }
  });

  it('a QR code that isn’t a receipt gets no photo button', async () => {
    await renderRouter(routes, { initialUrl: '/' });
    await scan('https://example.com');
    expect(screen.queryByRole('button', { name: 'Take a photo' })).toBeNull();
  });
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

describe('quick scan from the home-screen widget (F14)', () => {
  /** Cold start at the widget's link, then the camera sees `text`. */
  async function quickScan(text: string) {
    await renderRouter(anchoredRoutes, { initialUrl: '/scan?quick=1' });
    await act(async () => mockScan!({ data: text }));
  }

  it('saves the receipt at once, and Close leaves the app on Android', async () => {
    Platform.OS = 'android';
    await quickScan(receipt);

    expect(await added()).toBeOnTheScreen();
    expect(screen.getByLabelText('1.234,56 RSD')).toBeOnTheScreen();
    expect(screen.getByText(/^Today, 0?9:15/)).toBeOnTheScreen();
    expect(category('Other')).toBeOnTheScreen();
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
    expect(category('Food')).toBeOnTheScreen();
  });

  it('changes the category from the list, and remembers it for the shop', async () => {
    await quickScan(receipt);
    await added();
    await pickCategory('Other', 'Home');
    expect(category('Home')).toBeOnTheScreen();
    expect(screen.queryByRole('radio', { name: 'Home' })).toBeNull(); // the list closed
    expect(screen.getByText('Home this month: 1.234,56 RSD')).toBeOnTheScreen();
    expect(listExpenses(mockDb!, ALL_TIME)[0]!.categoryId).toBe(byName('Home').id);
    expect(shopCategory(mockDb!, 'ABCD1234')).toBe(byName('Home').id);

    // Uncategorized: no month line.
    await pickCategory('Home', 'Uncategorized');
    expect(listExpenses(mockDb!, ALL_TIME)[0]!.categoryId).toBeNull();
    expect(category('Uncategorized')).toBeOnTheScreen();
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

  it('Open app goes to Home, with the receipt kept', async () => {
    await quickScan(receipt);
    await added();
    await press('Open app');
    expect(await screen.findByRole('button', { name: 'Scan receipt' })).toBeOnTheScreen();
    expect(screen.queryByText('Receipt added')).toBeNull();
    expect(listExpenses(mockDb!, ALL_TIME)).toHaveLength(1);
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
