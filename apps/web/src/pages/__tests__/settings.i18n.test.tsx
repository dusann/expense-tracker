import { declineMonths } from '@expense-tracker/core/i18n';
// F11 in Settings, Trips and the Excel export: picking Srpski switches the app at once.
import { getLanguage, setLanguage } from '@expense-tracker/core/db/language';
import { generateRecurring } from '@expense-tracker/core/db/recurring';
import { startTrip } from '@expense-tracker/core/db/trips';
import type { Db } from '@expense-tracker/core/db/types';
import { formatSpan, toLocalIso } from '@expense-tracker/core/lib/dates';
import { screen, waitFor } from '@testing-library/react';
import { strFromU8, unzipSync } from 'fflate';

import { renderApp, setupDb } from '@/test/renderApp';

const files = vi.hoisted(() => ({
  downloadFile: vi.fn<(bytes: Uint8Array, fileName: string, mimeType: string) => void>(),
  pickTextFile: vi.fn<() => Promise<{ name: string; text: string } | null>>(),
}));
vi.mock('@/lib/files', () => files);

let db: Db;

beforeEach(async () => {
  db = await setupDb();
  files.downloadFile.mockReset();
  files.pickTextFile.mockReset();
});

it('switches Settings to Serbian at once and saves the language', async () => {
  const { user } = renderApp('/settings');
  expect(screen.getByLabelText('Language')).toHaveDisplayValue('English');

  await user.selectOptions(screen.getByLabelText('Language'), 'sr');

  expect(getLanguage(db)).toBe('sr');
  expect(screen.getByRole('heading', { level: 1, name: 'Podešavanja' })).toBeInTheDocument();
  expect(screen.getByLabelText('Jezik')).toHaveDisplayValue('Srpski');
  expect(
    screen.getByRole('link', { name: 'Upravljanje kategorijama, 7 kategorija' }),
  ).toBeInTheDocument();
  expect(screen.getByRole('option', { name: 'EUR · Evro' })).toBeInTheDocument();
  expect(screen.getByText(/^Verzija .* · Podaci ostaju u ovom pregledaču$/)).toBeInTheDocument();
});

it('shows a translated reason when a file is not a backup', async () => {
  setLanguage(db, 'sr');
  files.pickTextFile.mockResolvedValue({ name: 'notes.json', text: '{"hello":1}' });
  const { user } = renderApp('/settings');
  await user.click(screen.getByRole('button', { name: 'Vrati iz rezervne kopije' }));
  await waitFor(() =>
    expect(screen.getByRole('status')).toHaveTextContent(
      'Vraćanje nije moguće: Ovo nije rezervna kopija ove aplikacije',
    ),
  );
});

it('shows Trips in Serbian with Serbian dates', () => {
  const started = new Date(2026, 6, 10, 9);
  startTrip(db, 'Grčka', started);
  setLanguage(db, 'sr');
  renderApp('/trips');

  expect(screen.getByRole('heading', { level: 1, name: 'Putovanja' })).toBeInTheDocument();
  const span = formatSpan(toLocalIso(started), toLocalIso(new Date()), 'sr-Latn-RS');
  const start = span.split(' – ')[0]!;
  expect(start).toMatch(/^10\. jul/);
  expect(
    screen.getByText(`U toku · od ${declineMonths(start, 'gen')} · 0 unosa`),
  ).toBeInTheDocument();
  expect(screen.getByRole('link', { name: `Grčka, aktivno, ${span}, 0 RSD` })).toBeInTheDocument();
});

it('exports a Serbian workbook', async () => {
  generateRecurring(db);
  setLanguage(db, 'sr');
  const { user } = renderApp('/settings');
  await user.click(screen.getByRole('button', { name: 'Izvoz u Excel' }));
  expect(screen.getByRole('radio', { name: /^Ovaj mesec/ })).toBeChecked();
  await user.click(screen.getByRole('button', { name: 'Izvezi i preuzmi' }));

  await waitFor(() => expect(files.downloadFile).toHaveBeenCalledTimes(1));
  const [bytes, fileName] = files.downloadFile.mock.calls[0]!;
  expect(fileName).toMatch(/^expenses_\d{4}-\d{2}\.xlsx$/);
  const workbook = strFromU8(unzipSync(bytes)['xl/workbook.xml']!);
  expect(workbook).toMatch(/name="Rezime".*name="Po mesecima".*name="Unosi"/s);
  expect(screen.getByRole('status')).toHaveTextContent(`Preuzeto: ${fileName}`);
});
