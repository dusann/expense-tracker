// F12 on the web: Scan receipt → a photo → the expense dialog filled in → Save remembers the shop's
// category; the same receipt again is caught. The QR reading itself (canvas, jsQR) is mocked here.
import { setLanguage } from '@expense-tracker/core/db/language';
import { setReceiptDefaultCategory, shopCategory } from '@expense-tracker/core/db/receipts';
import { listCategories, listExpenses } from '@expense-tracker/core/db/repository';
import type { Db } from '@expense-tracker/core/db/types';
import { ALL_TIME } from '@expense-tracker/core/lib/dates';
import { receiptUrl } from '@expense-tracker/core/receipts/testReceipt';
import { screen, within } from '@testing-library/react';
import type { UserEvent } from '@testing-library/user-event';

import { readQrFromFile } from '@/lib/readQr';
import { renderApp, setupDb } from '@/test/renderApp';

vi.mock('@/lib/readQr', () => ({ readQrFromFile: vi.fn(), readQrFromVideo: vi.fn() }));

let db: Db;
const issued = new Date();
issued.setHours(9, 15, 0, 0);
const receipt = receiptUrl({ issued, total: 1234_5600 }); // 1.234,56 RSD
const photo = new File(['jpeg'], 'receipt.jpg', { type: 'image/jpeg' });

/** Opens Scan receipt and "chooses a photo" whose QR code holds `text`. */
async function scanPhoto(user: UserEvent, text: string | null, buttonName = 'Scan receipt') {
  vi.mocked(readQrFromFile).mockResolvedValue(text);
  await user.click(screen.getByRole('button', { name: buttonName }));
  const dialog = screen.getByRole('dialog');
  await user.upload(within(dialog).getByLabelText(/Choose a photo|Izaberi fotografiju/), photo);
}

beforeEach(async () => {
  db = await setupDb();
});

it('adds a scanned receipt and pre-selects the shop category next time', async () => {
  const { user } = renderApp('/');
  await scanPhoto(user, receipt);

  const dialog = await screen.findByRole('dialog', { name: 'New expense' });
  expect(within(dialog).getByLabelText('Amount')).toHaveValue('1234,56');
  expect(within(dialog).getByText(/^From receipt · Today, 0?9:15/)).toBeInTheDocument();
  // An unknown shop starts in Other, the default receipt category.
  expect(within(dialog).getByRole('button', { name: 'Other' })).toHaveAttribute(
    'aria-pressed',
    'true',
  );
  await user.click(within(dialog).getByRole('button', { name: 'Food' }));
  await user.click(within(dialog).getByRole('button', { name: 'Save' }));

  expect(screen.getByRole('status')).toHaveTextContent('Saved 1.234,56 RSD');
  const food = listCategories(db).find((c) => c.name === 'Food')!;
  expect(listExpenses(db, ALL_TIME)).toMatchObject([
    { amountMinor: 123456, categoryId: food.id, spentAt: expect.stringMatching(/T09:15:00$/) },
  ]);
  expect(shopCategory(db, 'ABCD1234')).toBe(food.id);

  await scanPhoto(user, receiptUrl({ issued, total: 500_0000, totalCounter: 4712 }));
  const next = await screen.findByRole('dialog', { name: 'New expense' });
  expect(within(next).getByLabelText('Amount')).toHaveValue('500');
  expect(within(next).getByRole('button', { name: 'Food' })).toHaveAttribute(
    'aria-pressed',
    'true',
  );
});

it('starts an unknown shop in the receipt category chosen in Settings', async () => {
  setReceiptDefaultCategory(db, listCategories(db).find((c) => c.name === 'Home')!.id);
  const { user } = renderApp('/');
  await scanPhoto(user, receipt);
  const dialog = await screen.findByRole('dialog', { name: 'New expense' });
  expect(within(dialog).getByRole('button', { name: 'Home' })).toHaveAttribute(
    'aria-pressed',
    'true',
  );
});

it('catches a receipt that was already added and opens it instead', async () => {
  const { user } = renderApp('/');
  await scanPhoto(user, receipt);
  await user.click(screen.getByRole('button', { name: 'Save' }));

  await scanPhoto(user, receipt);
  const dialog = await screen.findByRole('dialog', { name: 'New expense' });
  expect(within(dialog).getByRole('alert')).toHaveTextContent(
    /^This receipt is already added \(Today, 0?9:15/,
  );
  expect(within(dialog).queryByRole('button', { name: 'Save' })).not.toBeInTheDocument();
  await user.click(within(dialog).getByRole('button', { name: 'Open' }));
  expect(await screen.findByRole('dialog', { name: 'Edit expense' })).toBeInTheDocument();
  expect(listExpenses(db, ALL_TIME)).toHaveLength(1);
});

it('explains a photo without a receipt QR code', async () => {
  const { user } = renderApp('/');
  await scanPhoto(user, null);
  expect(await screen.findByRole('alert')).toHaveTextContent('No QR code found in this photo');

  await user.upload(screen.getByLabelText('Choose a photo'), photo);
  vi.mocked(readQrFromFile).mockResolvedValue('https://example.com');
  await user.upload(screen.getByLabelText('Choose a photo'), photo);
  expect(await screen.findByRole('alert')).toHaveTextContent(
    'This QR code isn’t from a fiscal receipt',
  );
});

it('shows the receipt line in Serbian', async () => {
  setLanguage(db, 'sr');
  const { user } = renderApp('/');
  await scanPhoto(user, receipt, 'Skeniraj račun');
  const dialog = await screen.findByRole('dialog', { name: 'Novi trošak' });
  expect(within(dialog).getByText('Sa računa · Danas, 09:15')).toBeInTheDocument();
});
