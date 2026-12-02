// F5 category management: groups (top level, with a colour) and subcategories (inherit the colour).
// Names are unique within a parent (§4: enforced here, since SQLite UNIQUE ignores NULL parents).
import { and, asc, eq, isNull, ne, sql } from 'drizzle-orm';

import { newId } from '../lib/id';
import { groupPalette } from '../theme/tokens';

import { notifyDataChanged } from './changes';
import { type Category, categories, expenses } from './schema';
import type { Db } from './types';

// Messages stay in English for logs and tests; screens show t('categories.duplicateName', { name })
// or t('categories.nameRequired') instead.
export class DuplicateNameError extends Error {
  /** The clashing name, for the translated message. */
  readonly categoryName: string;
  constructor(categoryName: string) {
    super(`There is already a category called “${categoryName}” here`);
    this.name = 'DuplicateNameError';
    this.categoryName = categoryName;
  }
}

export class MissingNameError extends Error {
  constructor() {
    super('A category needs a name');
    this.name = 'MissingNameError';
  }
}

const siblingsOf = (parentId: string | null) =>
  parentId === null ? isNull(categories.parentId) : eq(categories.parentId, parentId);

function assertUniqueName(
  db: Db,
  name: string,
  parentId: string | null,
  exceptId?: string,
): string {
  const trimmed = name.trim();
  if (!trimmed) throw new MissingNameError();
  const clash = db
    .select({ id: categories.id })
    .from(categories)
    .where(
      and(
        siblingsOf(parentId),
        sql`lower(${categories.name}) = lower(${trimmed})`,
        exceptId ? ne(categories.id, exceptId) : undefined,
      ),
    )
    .get();
  if (clash) throw new DuplicateNameError(trimmed);
  return trimmed;
}

export type CategoryNode = Category & {
  subcategories: Category[];
  /** Confirmed + pending expenses filed here (incl. subcategories), not deleted. */
  expenseCount: number;
};

/** Groups with their subcategories, in display order. Archived ones last when included. */
export function categoryTree(db: Db): CategoryNode[] {
  const all = db
    .select()
    .from(categories)
    .orderBy(asc(categories.sortOrder), asc(categories.name))
    .all();
  const counts = new Map(
    db
      .select({
        groupId: sql<string>`coalesce(${categories.parentId}, ${categories.id})`,
        count: sql<number>`count(*)`,
      })
      .from(expenses)
      .innerJoin(categories, eq(expenses.categoryId, categories.id))
      .where(isNull(expenses.deletedAt))
      .groupBy(sql`coalesce(${categories.parentId}, ${categories.id})`)
      .all()
      .map((r) => [r.groupId, r.count]),
  );
  return all
    .filter((c) => c.parentId === null)
    .map((group) => ({
      ...group,
      subcategories: all.filter((c) => c.parentId === group.id),
      expenseCount: counts.get(group.id) ?? 0,
    }));
}

export function addGroup(db: Db, name: string, color?: string): Category {
  const trimmed = assertUniqueName(db, name, null);
  const groups = db.select().from(categories).where(isNull(categories.parentId)).all();
  const used = new Set(groups.map((g) => g.color));
  const row = db
    .insert(categories)
    .values({
      id: newId(),
      name: trimmed,
      parentId: null,
      color: color ?? groupPalette.find((c) => !used.has(c)) ?? groupPalette[0],
      sortOrder: Math.max(-1, ...groups.map((g) => g.sortOrder)) + 1,
    })
    .returning()
    .get();
  notifyDataChanged();
  return row;
}

export function addSubcategory(db: Db, groupId: string, name: string): Category {
  const group = db.select().from(categories).where(eq(categories.id, groupId)).get();
  if (!group || group.parentId !== null) throw new Error('Subcategories belong to a group');
  const trimmed = assertUniqueName(db, name, groupId);
  const siblings = db.select().from(categories).where(eq(categories.parentId, groupId)).all();
  const row = db
    .insert(categories)
    .values({
      id: newId(),
      name: trimmed,
      parentId: groupId,
      sortOrder: Math.max(-1, ...siblings.map((s) => s.sortOrder)) + 1,
    })
    .returning()
    .get();
  notifyDataChanged();
  return row;
}

export function getCategory(db: Db, id: string): Category | undefined {
  return db.select().from(categories).where(eq(categories.id, id)).get();
}

/** Rename, recolour (groups only) or archive. Archived categories leave the chips but keep history. */
export function updateCategory(
  db: Db,
  id: string,
  patch: { name?: string; color?: string; archived?: boolean },
): Category {
  const current = getCategory(db, id);
  if (!current) throw new Error(`Category ${id} not found`);
  const name =
    patch.name !== undefined
      ? assertUniqueName(db, patch.name, current.parentId, id)
      : current.name;
  const row = db
    .update(categories)
    .set({
      name,
      ...(patch.color !== undefined && current.parentId === null && { color: patch.color }),
      ...(patch.archived !== undefined && { archived: patch.archived }),
    })
    .where(eq(categories.id, id))
    .returning()
    .get();
  notifyDataChanged();
  return row!;
}

/** Swaps a category with its previous (-1) or next (+1) sibling. Returns false at either end. */
export function moveCategory(db: Db, id: string, direction: -1 | 1): boolean {
  const current = getCategory(db, id);
  if (!current) return false;
  const siblings = db
    .select()
    .from(categories)
    .where(siblingsOf(current.parentId))
    .orderBy(asc(categories.sortOrder), asc(categories.name))
    .all();
  const index = siblings.findIndex((s) => s.id === id);
  const other = siblings[index + direction];
  if (!other) return false;
  db.transaction((tx) => {
    // Renumber all siblings so equal sort orders can't make a swap a no-op.
    siblings.forEach((s, i) => {
      const order = s.id === id ? index + direction : s.id === other.id ? index : i;
      tx.update(categories).set({ sortOrder: order }).where(eq(categories.id, s.id)).run();
    });
  });
  notifyDataChanged();
  return true;
}
