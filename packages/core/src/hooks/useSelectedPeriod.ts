import { getMonthStartDay } from '../db/repository';
import { type PeriodKey, periodKeyFor } from '../lib/dates';
import { useUiStore } from '../store/ui';

import { useDbQuery } from './useDbQuery';

/** The month shown on Home and the Dashboard (shared), never later than the running month. */
export function useSelectedPeriod(now: Date) {
  const selected = useUiStore((s) => s.selectedPeriod);
  const setSelected = useUiStore((s) => s.setSelectedPeriod);
  const monthStartDay = useDbQuery(getMonthStartDay);
  const currentKey = periodKeyFor(now, monthStartDay);
  const key = selected !== null && selected < currentKey ? selected : currentKey;
  return {
    key,
    currentKey,
    isCurrent: key === currentKey,
    monthStartDay,
    goTo: (period: PeriodKey) => setSelected(period >= currentKey ? null : period),
  };
}
