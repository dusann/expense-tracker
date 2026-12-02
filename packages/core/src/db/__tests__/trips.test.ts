import { periodRange } from '../../lib/dates';

import {
  addExpense,
  listCategories,
  listExpenses,
  periodTotal,
  updateExpense,
} from '../repository';
import { seedIfEmpty } from '../seed';
import { createTestDb } from '../test-db';
import {
  deleteTrip,
  endTrip,
  getActiveTrip,
  listTrips,
  restoreTrip,
  resumeTrip,
  startTrip,
  tripSummary,
} from '../trips';
import type { Db } from '../types';

const RSD = (n: number) => n * 100;
const START = new Date(2026, 6, 10, 9, 0);
const LATER = new Date(2026, 6, 14, 20, 0);

let db: Db;
let cat: Record<string, string>;

beforeEach(async () => {
  db = await createTestDb();
  seedIfEmpty(db);
  cat = Object.fromEntries(listCategories(db).map((c) => [c.name, c.id]));
});

it('keeps one active trip; starting another ends it', () => {
  const greece = startTrip(db, ' Greece 2026 ', START);
  expect(greece.name).toBe('Greece 2026');
  expect(getActiveTrip(db)?.id).toBe(greece.id);
  const italy = startTrip(db, 'Italy', LATER);
  expect(getActiveTrip(db)?.id).toBe(italy.id);
  expect(listTrips(db).find((t) => t.id === greece.id)?.endedAt).toBe('2026-07-14T20:00:00');
  endTrip(db, italy.id, LATER);
  expect(getActiveTrip(db)).toBeUndefined();
  resumeTrip(db, italy.id);
  expect(getActiveTrip(db)?.id).toBe(italy.id);
});

it('summarises a trip by group without changing the month', () => {
  const trip = startTrip(db, 'Greece 2026', START);
  const add = (rsd: number, name: string | null, spentAt: string, onTrip = true) =>
    addExpense(db, {
      amountMinor: RSD(rsd),
      categoryId: name ? cat[name] : null,
      spentAt,
      tripId: onTrip ? trip.id : null,
    });
  add(3200, 'Going Out', '2026-07-10T20:00:00');
  add(1800, 'Food/Home', '2026-07-11T10:00:00');
  add(900, 'Going Out', '2026-07-12T13:00:00');
  add(12000, 'Trips', '2026-07-10T08:00:00');
  add(500, 'Food/Home', '2026-07-12T09:00:00', false); // not on the trip
  endTrip(db, trip.id, LATER);

  const summary = tripSummary(db, trip.id)!;
  expect(summary.totalMinor).toBe(RSD(17900));
  expect(summary.days).toBe(5); // 10–14 July
  expect(summary.perDayMinor).toBe(RSD(3580));
  expect(summary.byGroup.map((g) => [g.name, g.totalMinor, g.count])).toEqual([
    ['Trips', RSD(12000), 1],
    ['Going Out', RSD(4100), 2],
    ['Food/Home', RSD(1800), 1],
  ]);
  // The month counts everything once, trip or not.
  expect(periodTotal(db, periodRange('2026-07', 1))).toBe(RSD(18400));
  expect(listTrips(db)[0]).toMatchObject({ totalMinor: RSD(17900), count: 4 });
});

it('lists trip names on rows and filters by trip', () => {
  const trip = startTrip(db, 'Greece 2026', START);
  const tagged = addExpense(db, {
    amountMinor: 100,
    spentAt: '2026-07-10T10:00:00',
    tripId: trip.id,
  });
  addExpense(db, { amountMinor: 100, spentAt: '2026-07-10T11:00:00' });
  const july = periodRange('2026-07', 1);
  expect(listExpenses(db, july).find((e) => e.id === tagged.id)?.tripName).toBe('Greece 2026');
  expect(listExpenses(db, july, { tripId: trip.id }).map((e) => e.id)).toEqual([tagged.id]);

  updateExpense(db, tagged.id, { tripId: null });
  expect(listExpenses(db, july, { tripId: trip.id })).toHaveLength(0);
});

it('deletes a trip but keeps its expenses, with undo', () => {
  const trip = startTrip(db, 'Greece 2026', START);
  const e = addExpense(db, { amountMinor: 100, spentAt: '2026-07-10T10:00:00', tripId: trip.id });
  const deleted = deleteTrip(db, trip.id);
  expect(listTrips(db)).toHaveLength(0);
  const row = listExpenses(db, periodRange('2026-07', 1)).find((x) => x.id === e.id);
  expect(row).toMatchObject({ tripId: null, tripName: null });
  restoreTrip(db, deleted);
  expect(listExpenses(db, periodRange('2026-07', 1), { tripId: trip.id })).toHaveLength(1);
});
