// F11 in Serbian: Recurring expenses and Manage categories, and a live language switch.
import { getDb } from '@expense-tracker/core/db/client';
import { setLanguage } from '@expense-tracker/core/db/language';
import { generateRecurring, recurringOverview } from '@expense-tracker/core/db/recurring';
import type { Db } from '@expense-tracker/core/db/types';
import { act, screen, within } from '@testing-library/react';

import { renderApp, setupDb } from '@/test/renderApp';

let db: Db;

beforeEach(async () => {
  db = await setupDb();
  generateRecurring(db);
});

describe('in Serbian', () => {
  beforeEach(() => setLanguage(db, 'sr'));

  it('lists the recurring template with the monthly total and tags', () => {
    renderApp('/recurring');
    expect(screen.getByRole('heading', { name: 'Stalni troškovi' })).toBeInTheDocument();
    const summary = screen.getByRole('region', { name: 'Ukupno mesečno' });
    expect(summary).toHaveTextContent('Dodaje se automatski 1. dana svakog meseca');
    expect(summary).toHaveTextContent('14.000RSD / mesečno');
    expect(summary).toHaveTextContent(
      'Računa se u kategoriji Recurring Expenses · 6 aktivnih, 1 pauziran',
    );
    expect(screen.getByRole('button', { name: 'Gym, pauzirano' })).toHaveTextContent('Pauzirano');
    expect(screen.getByRole('button', { name: 'Tax, iznos se menja' })).toHaveTextContent(
      'Promenljivo',
    );
  });

  it('adds a recurring expense through the dialog', async () => {
    const { user } = renderApp('/recurring');
    await user.click(screen.getByRole('button', { name: 'Dodaj stalni trošak' }));
    const dialog = screen.getByRole('dialog', { name: 'Novi stalni trošak' });
    expect(within(dialog).getByRole('button', { name: 'Fiksni iznos' })).toBeInTheDocument();
    expect(within(dialog).getByText(/^Inače počinje 1\. [a-z]+a$/)).toBeInTheDocument();

    await user.type(within(dialog).getByLabelText('Naziv'), 'Netflix');
    await user.type(within(dialog).getByLabelText('Iznos svakog meseca'), '1200');
    await user.click(within(dialog).getByRole('switch', { name: /^Dodaj i za / }));
    await user.click(within(dialog).getByRole('button', { name: 'Sačuvaj' }));

    expect(screen.getByRole('status')).toHaveTextContent('Dodato: Netflix');
    expect(screen.getByRole('button', { name: 'Netflix, 1.200 RSD' })).toBeInTheDocument();
    expect(
      recurringOverview(db)
        .categories.flatMap((c) => c.items)
        .some((i) => i.name === 'Netflix'),
    ).toBe(true);
  });

  it('manages categories and refuses a duplicate name in Serbian', async () => {
    const { user } = renderApp('/categories');
    expect(screen.getByRole('heading', { name: 'Upravljanje kategorijama' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Dodaj potkategoriju u Trips' })).toHaveTextContent(
      'Dodaj potkategoriju',
    );

    await user.click(screen.getByRole('button', { name: 'Dodaj kategoriju' }));
    const dialog = screen.getByRole('dialog', { name: 'Nova kategorija' });
    await user.type(within(dialog).getByLabelText('Naziv'), 'trips{Enter}');
    expect(within(dialog).getByText('Ovde već postoji kategorija „trips“')).toBeInTheDocument();
    expect(within(dialog).getByRole('radio', { name: 'Boja #D64545' })).toBeInTheDocument();
  });
});

it('switches to Serbian while the page is open', async () => {
  renderApp('/recurring');
  expect(screen.getByRole('heading', { name: 'Recurring expenses' })).toBeInTheDocument();

  await act(async () => setLanguage(getDb(), 'sr'));
  expect(screen.getByRole('heading', { name: 'Stalni troškovi' })).toBeInTheDocument();
  expect(screen.getByRole('region', { name: 'Ukupno mesečno' })).toHaveTextContent(
    'Dodaje se automatski 1. dana svakog meseca',
  );
  expect(screen.getByRole('button', { name: 'Dodaj stalni trošak' })).toBeInTheDocument();
});
