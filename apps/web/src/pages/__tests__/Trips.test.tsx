import { addExpense, listExpenses, listGroups } from '@expense-tracker/core/db/repository';
import { getActiveTrip, getTrip, listTrips, startTrip } from '@expense-tracker/core/db/trips';
import type { Db } from '@expense-tracker/core/db/types';
import { ALL_TIME } from '@expense-tracker/core/lib/dates';
import { screen, within } from '@testing-library/react';

import { renderApp, setupDb } from '@/test/renderApp';

let db: Db;

const groupId = (name: string) => listGroups(db).find((g) => g.name === name)!.id;
const toast = () => screen.getByRole('status');
const daysAgo = (n: number) => {
  const date = new Date();
  date.setDate(date.getDate() - n);
  return date;
};

beforeEach(async () => {
  db = await setupDb();
});

describe('Trips list', () => {
  it('starts a trip, and starting another ends the active one', async () => {
    const { user } = renderApp('/trips');
    expect(screen.getByText(/^No trips yet/)).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Start a trip' }));
    await user.type(screen.getByLabelText('Name'), 'Greece 2026');
    await user.click(screen.getByRole('button', { name: 'Start trip' }));

    expect(getActiveTrip(db)?.name).toBe('Greece 2026');
    expect(toast()).toHaveTextContent('Greece 2026 started — new expenses are added to it');
    expect(screen.getByRole('link', { name: /^Greece 2026, active, .*, 0 RSD$/ })).toHaveAttribute(
      'href',
      `/trips/${getActiveTrip(db)!.id}`,
    );

    await user.click(screen.getByRole('button', { name: 'Start a trip' }));
    expect(screen.getByText(/^This ends Greece 2026\./)).toBeInTheDocument();
    await user.type(screen.getByLabelText('Name'), 'Crete{Enter}');

    expect(getActiveTrip(db)?.name).toBe('Crete');
    expect(listTrips(db).find((t) => t.name === 'Greece 2026')?.endedAt).not.toBeNull();
    expect(screen.getByRole('link', { name: /^Crete, active,/ })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: /^Greece 2026, [^a]/ })).toBeInTheDocument();
  });

  it('does not start a trip without a name', async () => {
    const { user } = renderApp('/trips');
    await user.click(screen.getByRole('button', { name: 'Start a trip' }));
    expect(screen.getByRole('button', { name: 'Start trip' })).toBeDisabled();
    await user.type(screen.getByLabelText('Name'), '   ');
    expect(screen.getByRole('button', { name: 'Start trip' })).toBeDisabled();
  });

  it('lists trips with their totals and opens one', async () => {
    const trip = startTrip(db, 'Greece 2026');
    addExpense(db, { amountMinor: 300_000, tripId: trip.id });
    const { user } = renderApp('/trips');

    const row = screen.getByRole('link', { name: /^Greece 2026, active, .*, 3\.000 RSD$/ });
    expect(row).toHaveTextContent('1 entry');
    await user.click(row);
    expect(screen.getByRole('heading', { level: 1, name: 'Greece 2026' })).toBeInTheDocument();
  });
});

describe('Trip page', () => {
  let tripId: string;

  beforeEach(() => {
    tripId = startTrip(db, 'Greece 2026', daysAgo(2)).id;
    addExpense(db, {
      amountMinor: 300_000,
      categoryId: groupId('Going Out'),
      note: 'Taverna',
      tripId,
    });
    addExpense(db, { amountMinor: 150_000, categoryId: groupId('Food/Home'), tripId });
    addExpense(db, { amountMinor: 99_900, note: 'Not on the trip' });
  });

  it('shows the total, days, average per day, categories and entries', async () => {
    const { user } = renderApp(`/trips/${tripId}`);

    const summary = screen.getByRole('region', { name: 'Trip summary' });
    expect(within(summary).getByText('Total').nextSibling).toHaveTextContent('4.500 RSD');
    expect(within(summary).getByText('Days').nextSibling).toHaveTextContent('3 days');
    expect(within(summary).getByText('Average per day').nextSibling).toHaveTextContent('1.500 RSD');
    expect(within(summary).getByText('On now')).toBeInTheDocument();

    expect(screen.getByLabelText('Going Out, 67%, 3.000 RSD')).toBeInTheDocument();
    expect(screen.getByLabelText('Food/Home, 33%, 1.500 RSD')).toBeInTheDocument();
    expect(screen.getByLabelText('Sum 4.500 RSD')).toBeInTheDocument();
    expect(screen.queryByText(/Not on the trip/)).toBeNull();

    // Entries grouped by day; a row opens the expense dialog.
    const today = screen.getByRole('region', { name: 'Today' });
    expect(today).toHaveTextContent('4.500 RSD');
    await user.click(
      within(today).getByRole('button', { name: /^Going Out, 3\.000 RSD, Taverna/ }),
    );
    expect(await screen.findByLabelText('Amount')).toHaveValue('3000'); // focused, so unformatted
  });

  it('ends the trip with Undo, and continues it', async () => {
    const { user } = renderApp(`/trips/${tripId}`);

    await user.click(screen.getByRole('button', { name: 'End trip' }));
    expect(getActiveTrip(db)).toBeUndefined();
    expect(toast()).toHaveTextContent('Greece 2026 ended');
    await user.click(within(toast()).getByRole('button', { name: 'Undo' }));
    expect(getActiveTrip(db)?.id).toBe(tripId);

    await user.click(screen.getByRole('button', { name: 'End trip' }));
    await user.click(screen.getByRole('button', { name: 'Continue this trip' }));
    expect(getActiveTrip(db)?.id).toBe(tripId);
    expect(screen.getByRole('button', { name: 'End trip' })).toBeInTheDocument();
  });

  it('renames the trip', async () => {
    const { user } = renderApp(`/trips/${tripId}`);
    await user.click(screen.getByRole('button', { name: 'Rename trip' }));
    const name = screen.getByLabelText('Name');
    expect(name).toHaveValue('Greece 2026');
    await user.clear(name);
    await user.type(name, 'Crete');
    await user.click(screen.getByRole('button', { name: 'Save' }));

    expect(getTrip(db, tripId)?.name).toBe('Crete');
    expect(screen.getByRole('heading', { level: 1, name: 'Crete' })).toBeInTheDocument();
    expect(toast()).toHaveTextContent('Renamed to Crete');
  });

  it('deletes the trip but keeps its expenses, with Undo', async () => {
    const { user } = renderApp(`/trips/${tripId}`);
    await user.click(screen.getByRole('button', { name: 'Delete trip' }));

    expect(screen.getByRole('heading', { level: 1, name: 'Trips' })).toBeInTheDocument();
    expect(getTrip(db, tripId)).toBeUndefined();
    const all = listExpenses(db, ALL_TIME);
    expect(all).toHaveLength(3);
    expect(all.every((e) => e.tripId === null)).toBe(true);
    expect(toast()).toHaveTextContent('Deleted Greece 2026 (expenses kept)');

    await user.click(within(toast()).getByRole('button', { name: 'Undo' }));
    expect(getTrip(db, tripId)?.name).toBe('Greece 2026');
    expect(listExpenses(db, ALL_TIME).filter((e) => e.tripId === tripId)).toHaveLength(2);
    expect(screen.getByRole('link', { name: /^Greece 2026, active,/ })).toBeInTheDocument();
  });
});

it('shows a friendly not-found page for an unknown trip', async () => {
  const { user } = renderApp('/trips/nope');
  expect(screen.getByRole('heading', { level: 1, name: 'Trip not found' })).toBeInTheDocument();
  await user.click(screen.getByRole('link', { name: 'Back to trips' }));
  expect(screen.getByRole('heading', { level: 1, name: 'Trips' })).toBeInTheDocument();
});
