// Test helper (like test-db.ts): the first-launch seed plus a sample recurring template, 14.000 RSD a
// month in six active items and one paused. The app itself starts with no recurring expenses (F5); the
// tests were written against this template, so they keep it.
import seedData from './seed-data.json';

import { seedIfEmpty, type SeedData } from './seed';
import type { Db } from './types';

export const SAMPLE_RECURRING: SeedData['recurring_expenses'] = [
  { name: 'Electricity', category: 'utilities', default_amount_minor: 300000, active: true },
  {
    name: 'Phone, internet & TV',
    category: 'utilities',
    default_amount_minor: 300000,
    active: true,
  },
  { name: 'Fuel', category: 'transport', default_amount_minor: 600000, active: true },
  { name: 'Car maintenance', category: 'transport', default_amount_minor: null, active: true },
  { name: 'Tax', category: 'tax', default_amount_minor: null, active: true },
  { name: 'Bank fees', category: 'bank_fees', default_amount_minor: 200000, active: true },
  { name: 'Gym', category: 'fitness', default_amount_minor: 0, active: false },
];

/** seedIfEmpty with the sample recurring template. */
export function seedWithSamples(db: Db, now = new Date()): boolean {
  return seedIfEmpty(db, now, { ...seedData, recurring_expenses: SAMPLE_RECURRING });
}
