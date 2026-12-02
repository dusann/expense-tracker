// First-launch defaults from seed-data.json: groups, subcategories and settings. No recurring
// expenses: the app starts clean and the user adds their own.
import seedData from './seed-data.json';

import { toLocalIso } from '../lib/dates';
import { newId } from '../lib/id';

import { setSetting } from './repository';
import { categories, recurringExpenses } from './schema';
import type { Db } from './types';

export type SeedData = {
  currency: string;
  month_start_day: number;
  groups: {
    key: string;
    name: string;
    color: string;
    icon: string;
    subcategories: { key: string; name: string; icon: string }[];
  }[];
  /** Empty in the app's seed (a clean start); tests add a sample template (test-seed.ts). */
  recurring_expenses: {
    name: string;
    category: string;
    default_amount_minor: number | null;
    active: boolean;
  }[];
};

/** Inserts the defaults when the database has no categories yet. Returns true if it seeded. */
export function seedIfEmpty(db: Db, now = new Date(), data: SeedData = seedData): boolean {
  if (db.select({ id: categories.id }).from(categories).limit(1).get()) return false;

  const stamp = toLocalIso(now);
  db.transaction((tx) => {
    const idByKey = new Map<string, string>();

    data.groups.forEach((group, groupIndex) => {
      const groupId = newId();
      idByKey.set(group.key, groupId);
      tx.insert(categories)
        .values({
          id: groupId,
          name: group.name,
          color: group.color,
          icon: group.icon,
          sortOrder: groupIndex,
        })
        .run();
      group.subcategories.forEach((sub, subIndex) => {
        const subId = newId();
        idByKey.set(sub.key, subId);
        tx.insert(categories)
          .values({
            id: subId,
            name: sub.name,
            parentId: groupId,
            icon: sub.icon,
            sortOrder: subIndex,
          })
          .run();
      });
    });

    data.recurring_expenses.forEach((item, index) => {
      const categoryId = idByKey.get(item.category);
      if (!categoryId)
        throw new Error(`Seed: unknown category "${item.category}" for ${item.name}`);
      tx.insert(recurringExpenses)
        .values({
          id: newId(),
          name: item.name,
          defaultAmountMinor: item.default_amount_minor,
          categoryId,
          active: item.active,
          sortOrder: index,
          createdAt: stamp,
          updatedAt: stamp,
        })
        .run();
    });

    setSetting(tx, 'currency', data.currency);
    setSetting(tx, 'month_start_day', String(data.month_start_day));
  });
  return true;
}
