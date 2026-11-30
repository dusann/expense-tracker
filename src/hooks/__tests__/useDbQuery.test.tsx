// Regression: under the React Compiler, a memoized read must still re-run after a write.
import { act, render, screen } from '@testing-library/react-native';
import { Text } from 'react-native';

import { addExpense, listExpenses } from '@/db/repository';
import { createTestDb } from '@/db/test-db';
import type { Db } from '@/db/types';
import { ALL_TIME } from '@/lib/dates';

import { useDbQuery } from '../useDbQuery';

let mockDb: Db | undefined;
jest.mock('@/db/client', () => ({ getDb: () => mockDb }));

function Count({ limit }: { limit: number }) {
  const rows = useDbQuery((db) => listExpenses(db, ALL_TIME, { limit }));
  return <Text>{`rows ${rows.length}`}</Text>;
}

it('re-queries after a repository write', async () => {
  mockDb = await createTestDb();
  await render(<Count limit={10} />);
  expect(screen.getByText('rows 0')).toBeOnTheScreen();

  await act(() => {
    addExpense(mockDb!, { amountMinor: 100 });
  });
  expect(screen.getByText('rows 1')).toBeOnTheScreen();
});
