// First-launch defaults from design/seed-data.json (groups, subcategories, recurring template, settings).
import seedData from '../../design/seed-data.json';

import { toLocalIso } from '@/lib/dates';
import { newId } from '@/lib/id';

import { setSetting } from './repository';
import { categories, recurringExpenses } from './schema';
import type { Db } from './types';

type SeedData = typeof seedData;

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
