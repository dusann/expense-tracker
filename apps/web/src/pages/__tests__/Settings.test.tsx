import { categoryTree } from '@expense-tracker/core/db/categories';
import { generateRecurring } from '@expense-tracker/core/db/recurring';
import {
  addExpense,
  getCurrency,
  getMonthStartDay,
  getSetting,
} from '@expense-tracker/core/db/repository';
import { startTrip } from '@expense-tracker/core/db/trips';
import type { Db } from '@expense-tracker/core/db/types';
import { periodKeyFor } from '@expense-tracker/core/lib/dates';
import { fireEvent, screen, waitFor } from '@testing-library/react';
import { strFromU8, unzipSync } from 'fflate';

import { renderApp, setupDb } from '@/test/renderApp';

const files = vi.hoisted(() => ({
  downloadFile: vi.fn<(bytes: Uint8Array, fileName: string, mimeType: string) => void>(),
  pickTextFile: vi.fn<() => Promise<{ name: string; text: string } | null>>(),
}));
vi.mock('@/lib/files', () => files);

let db: Db;
const toast = () => screen.getByRole('status');
const lastDownload = () => {
  const call = files.downloadFile.mock.calls.at(-1)!;
  return { bytes: call[0], fileName: call[1], mimeType: call[2] };
};

beforeEach(async () => {
  db = await setupDb();
  files.downloadFile.mockReset();
  files.pickTextFile.mockReset();
});

describe('Links', () => {
  it('shows counts and links to categories, recurring and trips', async () => {
    startTrip(db, 'Greece 2026');
    const { user } = renderApp('/settings');

    expect(screen.getByRole('link', { name: 'Manage categories, 7 categories' })).toHaveAttribute(
      'href',
      '/categories',
    );
    expect(screen.getByRole('link', { name: /^Recurring expenses, .* \/ mo$/ })).toHaveAttribute(
      'href',
      '/recurring',
    );
    await user.click(screen.getByRole('link', { name: 'Trips, Greece 2026' }));
    expect(screen.getByRole('heading', { level: 1, name: 'Trips' })).toBeInTheDocument();
  });

  it('says when no trip is active', () => {
    renderApp('/settings');
    expect(screen.getByRole('link', { name: 'Trips, None active' })).toBeInTheDocument();
  });
});

describe('Preferences', () => {
  it('changes the currency and the month start day', async () => {
    const { user } = renderApp('/settings');

    await user.selectOptions(screen.getByLabelText('Currency'), 'EUR');
    expect(getCurrency(db)).toBe('EUR');
    expect(toast()).toHaveTextContent('Currency set to EUR. Amounts aren’t converted.');

    await user.selectOptions(screen.getByLabelText('Month starts on'), '25');
    expect(getMonthStartDay(db)).toBe(25);
    expect(screen.getByLabelText('Month starts on')).toHaveValue('25');
    expect(toast()).toHaveTextContent('Months now start on the 25th');
  });

  it('picks the category scanned receipts start in', async () => {
    const { user } = renderApp('/settings');
    const select = screen.getByLabelText('Receipt category');
    expect(select).toHaveDisplayValue('Other');

    await user.selectOptions(select, 'Food');
    const food = categoryTree(db).find((g) => g.name === 'Food')!;
    expect(getSetting(db, 'receipt_category_id')).toBe(food.id);
    expect(select).toHaveDisplayValue('Food');

    await user.selectOptions(select, 'Uncategorized');
    expect(getSetting(db, 'receipt_category_id')).toBe('');
  });
});

describe('Export to Excel', () => {
  it('downloads this month as a workbook', async () => {
    generateRecurring(db);
    const { user } = renderApp('/settings');
    await user.click(screen.getByRole('button', { name: 'Export to Excel' }));

    const fileName = `expenses_${periodKeyFor(new Date(), 1)}.xlsx`;
    expect(screen.getByRole('radio', { name: /^This month/ })).toBeChecked();
    expect(screen.getByText(fileName)).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Export and download' }));

    // The Excel writer loads on first export.
    await waitFor(() => expect(files.downloadFile).toHaveBeenCalledTimes(1));
    const file = lastDownload();
    expect(file.fileName).toBe(fileName);
    expect(file.mimeType).toBe('application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
    const workbook = strFromU8(unzipSync(file.bytes)['xl/workbook.xml']!);
    expect(workbook).toMatch(/name="Summary".*name="Monthly".*name="Entries"/s);
    expect(toast()).toHaveTextContent(`Downloaded ${fileName}`);
    expect(screen.queryByRole('dialog')).toBeNull();
  });

  it('names the file after the chosen period', async () => {
    const { user } = renderApp('/settings');
    await user.click(screen.getByRole('button', { name: 'Export to Excel' }));

    await user.click(screen.getByRole('radio', { name: /^All time/ }));
    expect(
      screen.getByText(/^expenses_\d{4}-\d{2}-\d{2}_\d{4}-\d{2}-\d{2}\.xlsx$/),
    ).toBeInTheDocument();

    await user.click(screen.getByRole('radio', { name: /^Custom range/ }));
    fireEvent.change(screen.getByLabelText('From'), { target: { value: '2026-01-01' } });
    fireEvent.change(screen.getByLabelText('To'), { target: { value: '2026-01-31' } });
    expect(screen.getByText('expenses_2026-01-01_2026-01-31.xlsx')).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Export and download' }));
    expect(lastDownload().fileName).toBe('expenses_2026-01-01_2026-01-31.xlsx');
  });
});

describe('Backup and restore', () => {
  it('backs up to a file and restores it after confirmation', async () => {
    addExpense(db, { amountMinor: 125_000, note: 'Keep me' });
    const { user } = renderApp('/settings');

    await user.click(screen.getByRole('button', { name: 'Back up to file' }));
    const file = lastDownload();
    expect(file.fileName).toMatch(/^expense-tracker-backup_\d{4}-\d{2}-\d{2}\.json$/);
    expect(file.mimeType).toBe('application/json');
    expect(getSetting(db, 'last_backup_at')).not.toBeNull();
    expect(toast()).toHaveTextContent(`Downloaded ${file.fileName}`);

    // Change the data, then restore the file.
    addExpense(db, { amountMinor: 99_900, note: 'After the backup' });
    files.pickTextFile.mockResolvedValue({ name: file.fileName, text: strFromU8(file.bytes) });
    await user.click(screen.getByRole('button', { name: 'Restore from backup' }));
    expect(
      await screen.findByText(
        /^Everything in the app is replaced by the backup from .* \(1 expense\)/,
      ),
    ).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Replace all data' }));

    await waitFor(() => expect(toast()).toHaveTextContent(/^Restored the backup from/));
    const notes = db.query.expenses
      .findMany()
      .sync()
      .map((e) => e.note);
    expect(notes).toContain('Keep me');
    expect(notes).not.toContain('After the backup');
  });

  it('keeps the data when the restore is cancelled', async () => {
    addExpense(db, { amountMinor: 125_000, note: 'Keep me' });
    const { user } = renderApp('/settings');
    await user.click(screen.getByRole('button', { name: 'Back up to file' }));
    const { bytes } = lastDownload();
    addExpense(db, { amountMinor: 99_900, note: 'Still here' });

    files.pickTextFile.mockResolvedValue({ name: 'backup.json', text: strFromU8(bytes) });
    await user.click(screen.getByRole('button', { name: 'Restore from backup' }));
    await user.click(await screen.findByRole('button', { name: 'Cancel' }));

    expect(screen.queryByRole('button', { name: 'Replace all data' })).toBeNull();
    const notes = db.query.expenses
      .findMany()
      .sync()
      .map((e) => e.note);
    expect(notes).toContain('Still here');
  });

  it('refuses a file that is not a backup', async () => {
    files.pickTextFile.mockResolvedValue({ name: 'notes.json', text: '{"hello":1}' });
    const { user } = renderApp('/settings');
    await user.click(screen.getByRole('button', { name: 'Restore from backup' }));
    await waitFor(() =>
      expect(toast()).toHaveTextContent('Can’t restore: Not an Expense Tracker backup'),
    );
    expect(screen.queryByRole('button', { name: 'Replace all data' })).toBeNull();
  });

  it('does nothing when the file picker is dismissed', async () => {
    files.pickTextFile.mockResolvedValue(null);
    const { user } = renderApp('/settings');
    await user.click(screen.getByRole('button', { name: 'Restore from backup' }));
    expect(files.pickTextFile).toHaveBeenCalledTimes(1);
    expect(screen.queryByRole('status')).toBeNull();
    expect(screen.queryByRole('dialog')).toBeNull();
  });
});

it('says where the data is kept', () => {
  renderApp('/settings');
  expect(screen.getByText(/^Version .* · Data stays in this browser$/)).toBeInTheDocument();
});
