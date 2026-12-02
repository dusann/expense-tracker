import { addGroup, addSubcategory, updateCategory } from '../categories';
import { subscribeDataChanges } from '../changes';
import { findReceiptExpense, rememberShopCategory, shopCategory } from '../receipts';
import { addExpense, deleteExpense, getSetting } from '../repository';
import { createTestDb } from '../test-db';
import type { Db } from '../types';

const NOW = new Date(2026, 11, 2, 12, 0);
const REF = 'ABCD1234-EFGH5678-42';

let db: Db;
beforeEach(async () => {
  db = await createTestDb();
});

describe('findReceiptExpense', () => {
  it('finds the expense added from a receipt, but not a deleted one', () => {
    expect(findReceiptExpense(db, REF)).toBeNull();
    const added = addExpense(db, { amountMinor: 125050, receiptRef: REF }, NOW);
    expect(added.receiptRef).toBe(REF);
    expect(findReceiptExpense(db, REF)?.id).toBe(added.id);
    expect(findReceiptExpense(db, 'other')).toBeNull();

    deleteExpense(db, added.id, NOW);
    expect(findReceiptExpense(db, REF)).toBeNull();
  });

  it('leaves receiptRef empty for expenses added by hand', () => {
    expect(addExpense(db, { amountMinor: 100 }, NOW).receiptRef).toBeNull();
  });
});

describe('shop categories', () => {
  it('remembers the last category chosen for a shop', () => {
    const food = addGroup(db, 'Food');
    const fun = addGroup(db, 'Fun');
    expect(shopCategory(db, 'SHOP1')).toBeNull();
    rememberShopCategory(db, 'SHOP1', food.id, NOW);
    expect(shopCategory(db, 'SHOP1')).toBe(food.id);
    rememberShopCategory(db, 'SHOP1', fun.id, NOW);
    expect(shopCategory(db, 'SHOP1')).toBe(fun.id);
    rememberShopCategory(db, 'SHOP1', null, NOW);
    expect(shopCategory(db, 'SHOP1')).toBeNull();
    expect(shopCategory(db, 'SHOP2')).toBeNull();
  });

  it('skips an archived category, or a subcategory of an archived group', () => {
    const food = addGroup(db, 'Food');
    const home = addSubcategory(db, food.id, 'Home');
    rememberShopCategory(db, 'SHOP1', home.id, NOW);
    expect(shopCategory(db, 'SHOP1')).toBe(home.id);
    updateCategory(db, food.id, { archived: true });
    expect(shopCategory(db, 'SHOP1')).toBeNull();
    updateCategory(db, food.id, { archived: false });
    updateCategory(db, home.id, { archived: true });
    expect(shopCategory(db, 'SHOP1')).toBeNull();
  });

  it('notifies open screens on write', () => {
    const listener = jest.fn();
    const off = subscribeDataChanges(listener);
    rememberShopCategory(db, 'SHOP1', null, NOW);
    off();
    expect(listener).toHaveBeenCalled();
  });
});

describe('addExpense from a receipt', () => {
  it('stores the receipt reference and remembers the category for the shop', () => {
    const food = addGroup(db, 'Food');
    addExpense(
      db,
      { amountMinor: 234050, categoryId: food.id, receiptRef: REF, shopId: 'SHOP1' },
      NOW,
    );
    expect(findReceiptExpense(db, REF)?.categoryId).toBe(food.id);
    expect(shopCategory(db, 'SHOP1')).toBe(food.id);
    expect(getSetting(db, 'last_category_id')).toBe(food.id);
  });

  it('an uncategorized scan clears the remembered category', () => {
    const food = addGroup(db, 'Food');
    rememberShopCategory(db, 'SHOP1', food.id, NOW);
    addExpense(db, { amountMinor: 100, receiptRef: REF, shopId: 'SHOP1' }, NOW);
    expect(shopCategory(db, 'SHOP1')).toBeNull();
  });
});
