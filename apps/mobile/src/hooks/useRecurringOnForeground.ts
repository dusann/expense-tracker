import { useEffect } from 'react';
import { AppState } from 'react-native';

import { getDb } from '@expense-tracker/core/db/client';
import { generateRecurring } from '@expense-tracker/core/db/recurring';

/**
 * §5: re-run recurring generation whenever the app comes back to the foreground, so a new month
 * is filled in without a restart. On web, AppState follows the tab's visibility.
 */
export function useRecurringOnForeground(): void {
  useEffect(() => {
    const subscription = AppState.addEventListener('change', (state) => {
      if (state === 'active') generateRecurring(getDb());
    });
    return () => subscription.remove();
  }, []);
}
