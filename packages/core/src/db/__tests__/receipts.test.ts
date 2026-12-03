import { addGroup, addSubcategory, updateCategory } from '../categories';
import { subscribeDataChanges } from '../changes';
import {
  addScannedReceipt,
  findReceiptExpense,
  receiptCategory,
  receiptDefaultCategory,
  rememberShopCategory,
  setReceiptDefaultCategory,
  shopCategory,
} from '../receipts';
import { addExpense, deleteExpense, getSetting, updateExpense } from '../repository';
import { createTestDb } from '../test-db';
import { startTrip } from '../trips';
import { expenses as expensesTable } from '../schema';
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

describe('default receipt category', () => {
  it('is the Other group until one is chosen', () => {
    expect(receiptDefaultCategory(db)).toBeNull();
    addGroup(db, 'Food');
    const other = addGroup(db, 'Other');
    expect(receiptDefaultCategory(db)).toBe(other.id);
    // Only the group: a subcategory called Other doesn't count.
    updateCategory(db, other.id, { name: 'Misc' });
    addSubcategory(db, other.id, 'Other');
    expect(receiptDefaultCategory(db)).toBeNull();
  });

  it('skips an archived Other group', () => {
    const other = addGroup(db, 'Other');
    updateCategory(db, other.id, { archived: true });
    expect(receiptDefaultCategory(db)).toBeNull();
  });

  it('follows the Settings choice, including Uncategorized', () => {
    addGroup(db, 'Other');
    const food = addGroup(db, 'Food');
    setReceiptDefaultCategory(db, food.id);
    expect(receiptDefaultCategory(db)).toBe(food.id);
    setReceiptDefaultCategory(db, null);
    expect(getSetting(db, 'receipt_category_id')).toBe('');
    expect(receiptDefaultCategory(db)).toBeNull();
  });

  it('falls back to Uncategorized when the chosen group is archived', () => {
    addGroup(db, 'Other');
    const food = addGroup(db, 'Food');
    setReceiptDefaultCategory(db, food.id);
    updateCategory(db, food.id, { archived: true });
    expect(receiptDefaultCategory(db)).toBeNull();
  });

  it('a remembered shop beats the default', () => {
    const other = addGroup(db, 'Other');
    const food = addGroup(db, 'Food');
    rememberShopCategory(db, 'SHOP1', food.id, NOW);
    expect(receiptCategory(db, 'SHOP1')).toBe(food.id);
    expect(receiptCategory(db, 'SHOP2')).toBe(other.id);
    // A shop remembered as Uncategorized follows the default too.
    rememberShopCategory(db, 'SHOP1', null, NOW);
    expect(receiptCategory(db, 'SHOP1')).toBe(other.id);
  });
});

describe('editing a scanned receipt', () => {
  it('remembers a changed category for the shop', () => {
    const other = addGroup(db, 'Other');
    const food = addGroup(db, 'Food');
    const added = addExpense(db, { amountMinor: 100, categoryId: other.id, receiptRef: REF }, NOW);
    expect(shopCategory(db, 'ABCD1234')).toBeNull();

    updateExpense(db, added.id, { categoryId: food.id }, NOW);
    expect(shopCategory(db, 'ABCD1234')).toBe(food.id);
  });

  it('leaves the shop alone when the category is unchanged or the expense has no receipt', () => {
    const other = addGroup(db, 'Other');
    const food = addGroup(db, 'Food');
    const scanned = addExpense(
      db,
      { amountMinor: 100, categoryId: other.id, receiptRef: REF },
      NOW,
    );
    updateExpense(db, scanned.id, { categoryId: other.id, amountMinor: 200 }, NOW);
    expect(shopCategory(db, 'ABCD1234')).toBeNull();

    const byHand = addExpense(db, { amountMinor: 100 }, NOW);
    updateExpense(db, byHand.id, { categoryId: food.id }, NOW);
    expect(shopCategory(db, 'ABCD1234')).toBeNull();
  });
});

describe('addScannedReceipt', () => {
  const receipt = {
    amountMinor: 123456,
    spentAt: '2026-12-01T09:15:00',
    receiptRef: REF,
    shopId: 'ABCD1234',
  };

  it('saves an unknown shop in the default category without remembering the shop', () => {
    const other = addGroup(db, 'Other');
    const result = addScannedReceipt(db, receipt, NOW);
    expect('added' in result && result.added).toMatchObject({
      amountMinor: 123456,
      spentAt: '2026-12-01T09:15:00',
      categoryId: other.id,
      receiptRef: REF,
      tripId: null,
      status: 'confirmed',
    });
    expect(shopCategory(db, 'ABCD1234')).toBeNull();
  });

  it('uses the shop category and the active trip', () => {
    addGroup(db, 'Other');
    const food = addGroup(db, 'Food');
    rememberShopCategory(db, 'ABCD1234', food.id, NOW);
    const trip = startTrip(db, 'Greece', NOW);
    const result = addScannedReceipt(db, receipt, NOW);
    expect('added' in result && result.added).toMatchObject({
      categoryId: food.id,
      tripId: trip.id,
    });
  });

  it('returns a receipt already added and saves nothing', () => {
    const first = addScannedReceipt(db, receipt, NOW);
    const again = addScannedReceipt(db, receipt, NOW);
    expect('duplicate' in again && again.duplicate.id).toBe('added' in first && first.added.id);
    expect(db.select().from(expensesTable).all()).toHaveLength(1);
  });
});
