// F9 trips: a tag on expenses next to their category. At most one trip is active (ended_at NULL).
import { and, desc, eq, inArray, isNull, sql } from 'drizzle-orm';

import { type PeriodRange, ALL_TIME, parseLocalIso, toLocalIso } from '../lib/dates';
import { newId } from '../lib/id';

import { notifyDataChanged } from './changes';
import { groupTotals, type GroupTotal } from './repository';
import { expenses, type Trip, trips } from './schema';
import type { Db } from './types';

const BATCH = 100;

export function getActiveTrip(db: Db): Trip | undefined {
  return db.select().from(trips).where(isNull(trips.endedAt)).orderBy(desc(trips.startedAt)).get();
}

export function getTrip(db: Db, id: string): Trip | undefined {
  return db.select().from(trips).where(eq(trips.id, id)).get();
}

export type TripListItem = Trip & { totalMinor: number; count: number };

/** All trips, newest first, with their confirmed totals. */
export function listTrips(db: Db): TripListItem[] {
  return db
    .select({
      trip: trips,
      totalMinor: sql<number>`coalesce(sum(case when ${expenses.status} = 'confirmed' then ${expenses.amountMinor} end), 0)`,
      count: sql<number>`count(${expenses.id})`,
    })
    .from(trips)
    .leftJoin(expenses, and(eq(expenses.tripId, trips.id), isNull(expenses.deletedAt)))
    .groupBy(trips.id)
    .orderBy(desc(trips.startedAt))
    .all()
    .map(({ trip, ...totals }) => ({ ...trip, ...totals }));
}

/** Starts a trip (ending the active one, if any). New expenses get tagged with it by default. */
export function startTrip(db: Db, name: string, now = new Date()): Trip {
  const trimmed = name.trim();
  if (!trimmed) throw new Error('A trip needs a name');
  const stamp = toLocalIso(now);
  const trip = db.transaction((tx) => {
    tx.update(trips).set({ endedAt: stamp }).where(isNull(trips.endedAt)).run();
    return tx
      .insert(trips)
      .values({ id: newId(), name: trimmed, startedAt: stamp, endedAt: null, createdAt: stamp })
      .returning()
      .get();
  });
  notifyDataChanged();
  return trip;
}

export function endTrip(db: Db, id: string, now = new Date()): void {
  db.update(trips)
    .set({ endedAt: toLocalIso(now) })
    .where(and(eq(trips.id, id), isNull(trips.endedAt)))
    .run();
  notifyDataChanged();
}

/** Undo for endTrip: makes it active again (ending any other active trip). */
export function resumeTrip(db: Db, id: string): void {
  db.transaction((tx) => {
    tx.update(trips)
      .set({ endedAt: toLocalIso(new Date()) })
      .where(isNull(trips.endedAt))
      .run();
    tx.update(trips).set({ endedAt: null }).where(eq(trips.id, id)).run();
  });
  notifyDataChanged();
}

export function renameTrip(db: Db, id: string, name: string): void {
  const trimmed = name.trim();
  if (!trimmed) throw new Error('A trip needs a name');
  db.update(trips).set({ name: trimmed }).where(eq(trips.id, id)).run();
  notifyDataChanged();
}

export type DeletedTrip = { trip: Trip; expenseIds: string[] };

/** Deletes a trip; its expenses stay and only lose the tag. Returns what Undo needs. */
export function deleteTrip(db: Db, id: string): DeletedTrip {
  const result = db.transaction((tx) => {
    const trip = tx.select().from(trips).where(eq(trips.id, id)).get();
    if (!trip) throw new Error(`Trip ${id} not found`);
    const tagged = tx
      .update(expenses)
      .set({ tripId: null })
      .where(eq(expenses.tripId, id))
      .returning({ id: expenses.id })
      .all();
    tx.delete(trips).where(eq(trips.id, id)).run();
    return { trip, expenseIds: tagged.map((e) => e.id) };
  });
  notifyDataChanged();
  return result;
}

export function restoreTrip(db: Db, deleted: DeletedTrip): void {
  db.transaction((tx) => {
    tx.insert(trips).values(deleted.trip).run();
    for (let i = 0; i < deleted.expenseIds.length; i += BATCH) {
      tx.update(expenses)
        .set({ tripId: deleted.trip.id })
        .where(inArray(expenses.id, deleted.expenseIds.slice(i, i + BATCH)))
        .run();
    }
  });
  notifyDataChanged();
}

export type TripSummary = {
  trip: Trip;
  totalMinor: number;
  /** Calendar days from start to end (or today), at least 1. */
  days: number;
  perDayMinor: number;
  byGroup: GroupTotal[];
};

const dayCount = (fromIso: string, toIso: string) => {
  const a = parseLocalIso(fromIso);
  const b = parseLocalIso(toIso);
  const days = Math.round(
    (Date.UTC(b.getFullYear(), b.getMonth(), b.getDate()) -
      Date.UTC(a.getFullYear(), a.getMonth(), a.getDate())) /
      86_400_000,
  );
  return Math.max(1, days + 1);
};

/** Totals for the trip screen: everything tagged with the trip, whenever it was spent. */
export function tripSummary(db: Db, id: string, now = new Date()): TripSummary | undefined {
  const trip = getTrip(db, id);
  if (!trip) return undefined;
  const byGroup = groupTotals(db, ALL_TIME as PeriodRange, { tripId: id });
  const totalMinor = byGroup.reduce((sum, g) => sum + g.totalMinor, 0);
  const days = dayCount(trip.startedAt, trip.endedAt ?? toLocalIso(now));
  return { trip, totalMinor, days, perDayMinor: Math.round(totalMinor / days), byGroup };
}
