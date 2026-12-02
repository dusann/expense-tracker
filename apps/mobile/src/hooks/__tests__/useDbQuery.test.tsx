// Regression: under the React Compiler, a memoized read must still re-run after a write.
import { act, render, screen } from '@testing-library/react-native';
import { Text } from 'react-native';

import { addExpense, listExpenses } from '@expense-tracker/core/db/repository';
import { createTestDb } from '@expense-tracker/core/db/test-db';
import type { Db } from '@expense-tracker/core/db/types';
import { ALL_TIME } from '@expense-tracker/core/lib/dates';

import { useDbQuery } from '@expense-tracker/core/hooks/useDbQuery';

let mockDb: Db | undefined;
jest.mock('@expense-tracker/core/db/client', () => ({ getDb: () => mockDb }));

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
