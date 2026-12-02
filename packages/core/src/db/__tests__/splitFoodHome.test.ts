// Migration 0004: an install from before the split has a Food/Home group; it becomes Food (same id,
// so its expenses stay) plus a new blue Home right after it. Run here on a database brought back to
// the old state, since a fresh test database already has the new defaults.
import { and, eq, isNull, sql } from 'drizzle-orm';

import migrations from '../../../drizzle/migrations';
import { categories } from '../schema';
import { seedIfEmpty } from '../seed';
import { createTestDb } from '../test-db';
import type { Db } from '../types';

const groups = (db: Db) =>
  db
    .select()
    .from(categories)
    .where(isNull(categories.parentId))
    .orderBy(categories.sortOrder)
    .all();

function runSplit(db: Db) {
  for (const statement of migrations.migrations.m0004!.split('--> statement-breakpoint')) {
    db.run(sql.raw(statement));
  }
}

/** The groups as they were before the split: …, Food/Home, Stuff/Gifts, … */
async function oldInstall(): Promise<Db> {
  const db = await createTestDb();
  seedIfEmpty(db);
  const home = groups(db).find((g) => g.name === 'Home')!;
  db.delete(categories).where(eq(categories.id, home.id)).run();
  db.update(categories)
    .set({ name: 'Food/Home' })
    .where(and(isNull(categories.parentId), eq(categories.name, 'Food')))
    .run();
  db.update(categories)
    .set({ sortOrder: sql`${categories.sortOrder} - 1` })
    .where(and(isNull(categories.parentId), sql`${categories.sortOrder} > ${home.sortOrder}`))
    .run();
  return db;
}

it('renames Food/Home to Food and adds Home after it', async () => {
  const db = await oldInstall();
  const before = groups(db).find((g) => g.name === 'Food/Home')!;
  runSplit(db);

  const after = groups(db);
  expect(after.map((g) => [g.name, g.sortOrder])).toEqual([
    ['Recurring Expenses', 0],
    ['Going Out', 1],
    ['Food', 2],
    ['Home', 3],
    ['Stuff/Gifts', 4],
    ['Trips', 5],
    ['Other', 6],
  ]);
  expect(after[2]).toMatchObject({ id: before.id, color: '#2F9E5B' });
  expect(after[3]).toMatchObject({ color: '#3E7BD9', icon: 'house', archived: false });
  expect(after[3]!.id).toMatch(
    /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/,
  );
});

it('leaves an install alone where the user already has a Home group', async () => {
  const db = await oldInstall();
  db.update(categories)
    .set({ name: 'Home' })
    .where(and(isNull(categories.parentId), eq(categories.name, 'Other')))
    .run();
  runSplit(db);
  const names = groups(db).map((g) => g.name);
  expect(names.filter((n) => n === 'Home')).toHaveLength(1);
  expect(names).toContain('Food');
  expect(names).not.toContain('Food/Home');
});

it('does nothing on a fresh install', async () => {
  const db = await createTestDb();
  runSplit(db);
  expect(groups(db)).toEqual([]);
});
