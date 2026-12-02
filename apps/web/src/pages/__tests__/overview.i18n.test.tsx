// Overview, History and Entries in Serbian (F11), and a live switch from English.
import { setLanguage } from '@expense-tracker/core/db/language';
import { addExpense } from '@expense-tracker/core/db/repository';
import type { Db } from '@expense-tracker/core/db/types';
import {
  formatPeriodLabel,
  periodKeyFor,
  periodRange,
  shiftPeriod,
  toLocalIso,
} from '@expense-tracker/core/lib/dates';
import { useUiStore } from '@expense-tracker/core/store/ui';
import { act, screen } from '@testing-library/react';

import { renderApp, setupDb } from '@/test/renderApp';

let db: Db;
const thisMonth = periodKeyFor(new Date(), 1);
const lastMonth = shiftPeriod(thisMonth, -1);
const sr = 'sr-Latn-RS';
const daysAgo = (days: number) => {
  const d = new Date();
  d.setDate(d.getDate() - days);
  d.setHours(0, 0, 0, 0);
  return toLocalIso(d);
};

beforeEach(async () => {
  db = await setupDb();
  useUiStore.setState({ historyRange: 'year' });
  addExpense(db, { amountMinor: 395_000, spentAt: daysAgo(0), note: 'Maxi' });
  addExpense(db, { amountMinor: 120_000, spentAt: daysAgo(1), note: 'Kiosk' });
  addExpense(db, { amountMinor: 1_000_000, spentAt: periodRange(lastMonth, 1).start, note: 'Big' });
});

it('shows Overview in Serbian: headline, pills and the month', () => {
  setLanguage(db, 'sr');
  renderApp('/');
  expect(screen.getByRole('heading', { name: 'Pregled' })).toBeInTheDocument();
  expect(screen.getByRole('region', { name: 'Potrošeno ovog meseca' })).toBeInTheDocument();
  expect(screen.getByText(/% manje nego u [a-z]+u$/)).toBeInTheDocument();
  expect(screen.getByText(/ispod proseka/)).toBeInTheDocument();
  // 'decembar 2026.': Intl's Serbian month name (lowercase) and year (with a period).
  const label = formatPeriodLabel(thisMonth, sr);
  expect(label).toMatch(/^[a-zčćšžđ]+ \d{4}\.$/);
  expect(screen.getByText(label)).toBeInTheDocument();
  expect(screen.getByText('Dnevna potrošnja')).toBeInTheDocument();
  expect(screen.getByLabelText(/^Zbir [\d.]+ RSD$/)).toBeInTheDocument();
});

it('shows Entries in Serbian: day headers and the empty state', async () => {
  setLanguage(db, 'sr');
  const { user } = renderApp('/entries');
  expect(screen.getByRole('heading', { name: 'Danas, 3.950 RSD' })).toBeInTheDocument();
  expect(screen.getByRole('heading', { name: 'Juče, 1.200 RSD' })).toBeInTheDocument();
  // A category with no expenses: the empty state names it.
  await user.click(screen.getByRole('button', { name: /Going Out/ }));
  expect(screen.getByText('Još nema troškova u kategoriji Going Out.')).toBeInTheDocument();
});

it('shows History in Serbian: labels and the month list', () => {
  setLanguage(db, 'sr');
  renderApp('/history');
  expect(screen.getByRole('heading', { name: 'Istorija' })).toBeInTheDocument();
  expect(screen.getByText('Mesečni prosek')).toBeInTheDocument();
  expect(screen.getByText(`Ova godina (${thisMonth.slice(0, 4)})`)).toBeInTheDocument();
  expect(screen.getByText('Do sada')).toBeInTheDocument();
  expect(
    screen.getByRole('button', {
      name: new RegExp(
        `^${formatPeriodLabel(thisMonth, sr)}, do sada, [\\d.]+ RSD, \\d+% manje nego prethodnog meseca$`,
      ),
    }),
  ).toBeInTheDocument();
});

it('switches the language live', () => {
  renderApp('/');
  expect(screen.getByRole('region', { name: 'Spent this month' })).toBeInTheDocument();
  act(() => setLanguage(db, 'sr'));
  expect(screen.getByRole('region', { name: 'Potrošeno ovog meseca' })).toBeInTheDocument();
  expect(screen.getByText(formatPeriodLabel(thisMonth, sr))).toBeInTheDocument();
  expect(screen.getByText('Nedavno')).toBeInTheDocument();
});
