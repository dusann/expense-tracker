import type { ExpenseRow } from '../../db/repository';

import { groupByDay } from '../entries';

const row = (id: string, spentAt: string): ExpenseRow => ({
  id,
  spentAt,
  amountMinor: 100,
  currency: 'RSD',
  note: null,
  status: 'confirmed',
  categoryId: null,
  recurringId: null,
  tripId: null,
  tripName: null,
  categoryName: null,
  groupId: null,
  groupName: null,
  color: null,
});

it('groups newest-first rows by day with SQL day totals', () => {
  const sections = groupByDay(
    [
      row('a', '2026-11-30T14:32:00'),
      row('b', '2026-11-30T08:05:00'),
      row('c', '2026-11-29T19:20:00'),
      row('d', '2026-11-28T07:10:00'),
    ],
    [
      { day: '2026-11-28', totalMinor: 610000 },
      { day: '2026-11-29', totalMinor: 905000 },
      { day: '2026-11-30', totalMinor: 394000 },
    ],
  );
  expect(sections.map((s) => [s.day, s.totalMinor, s.data.map((r) => r.id)])).toEqual([
    ['2026-11-30', 394000, ['a', 'b']],
    ['2026-11-29', 905000, ['c']],
    ['2026-11-28', 610000, ['d']],
  ]);
});

it('shows 0 for a day with only needs_amount entries', () => {
  expect(groupByDay([row('a', '2026-11-01T00:00:00')], [])[0]?.totalMinor).toBe(0);
});
