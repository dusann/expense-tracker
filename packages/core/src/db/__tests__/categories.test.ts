import {
  addGroup,
  addSubcategory,
  categoryTree,
  DuplicateNameError,
  moveCategory,
  updateCategory,
} from '../categories';
import { addExpense, listChipGroups, listGroups } from '../repository';
import { seedWithSamples } from '../test-seed';
import { createTestDb } from '../test-db';
import type { Db } from '../types';

let db: Db;
const tree = () => categoryTree(db);
const group = (name: string) => tree().find((g) => g.name === name)!;

beforeEach(async () => {
  db = await createTestDb();
  seedWithSamples(db);
});

it('lists groups with subcategories and expense counts', () => {
  addExpense(db, {
    amountMinor: 100,
    categoryId: group('Recurring Expenses').subcategories[0]!.id,
  });
  addExpense(db, { amountMinor: 100, categoryId: group('Trips').id });
  expect(tree().map((g) => [g.name, g.subcategories.length, g.expenseCount])).toEqual([
    ['Recurring Expenses', 5, 1],
    ['Going Out', 0, 0],
    ['Food', 0, 0],
    ['Home', 0, 0],
    ['Stuff/Gifts', 0, 0],
    ['Trips', 0, 1],
    ['Other', 0, 0],
  ]);
});

it('adds a group with the next unused palette colour, at the end', () => {
  const pets = addGroup(db, '  Pets ');
  expect(pets).toMatchObject({ name: 'Pets', color: '#D64545', parentId: null });
  expect(tree().at(-1)?.name).toBe('Pets');
});

it('adds subcategories under a group', () => {
  const vet = addSubcategory(db, addGroup(db, 'Pets').id, 'Vet');
  expect(vet.color).toBeNull(); // inherits the group colour
  expect(group('Pets').subcategories.map((s) => s.name)).toEqual(['Vet']);
});

it('keeps names unique within a parent, ignoring case', () => {
  expect(() => addGroup(db, 'trips')).toThrow(DuplicateNameError);
  const recurring = group('Recurring Expenses');
  expect(() => addSubcategory(db, recurring.id, 'TAX')).toThrow(DuplicateNameError);
  // The same name is fine under another parent.
  expect(() => addSubcategory(db, group('Trips').id, 'Tax')).not.toThrow();
  // Renaming to its own name (or a new case) is allowed.
  expect(updateCategory(db, group('Trips').id, { name: 'TRIPS' }).name).toBe('TRIPS');
  expect(() => updateCategory(db, group('Other').id, { name: 'Going out' })).toThrow(
    DuplicateNameError,
  );
});

it('recolours groups only', () => {
  const trips = updateCategory(db, group('Trips').id, { color: '#D64545' });
  expect(trips.color).toBe('#D64545');
  const tax = group('Recurring Expenses').subcategories.find((s) => s.name === 'Tax')!;
  expect(updateCategory(db, tax.id, { color: '#D64545' }).color).toBeNull();
});

it('reorders siblings and stops at the ends', () => {
  expect(moveCategory(db, group('Trips').id, -1)).toBe(true);
  expect(tree().map((g) => g.name)).toEqual([
    'Recurring Expenses',
    'Going Out',
    'Food',
    'Home',
    'Trips',
    'Stuff/Gifts',
    'Other',
  ]);
  expect(moveCategory(db, group('Recurring Expenses').id, -1)).toBe(false);
  expect(moveCategory(db, group('Other').id, 1)).toBe(false);
});

it('archives a group out of the chips but keeps it in the tree', () => {
  updateCategory(db, group('Trips').id, { archived: true });
  expect(listGroups(db).some((g) => g.name === 'Trips')).toBe(false);
  expect(listChipGroups(db).some((g) => g.name === 'Trips')).toBe(false);
  expect(group('Trips').archived).toBe(true);
});
