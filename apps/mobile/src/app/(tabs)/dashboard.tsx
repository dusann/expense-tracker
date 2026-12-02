// F4 / F7 Dashboard: Month | History.
import { Screen } from '@/components/Screen';
import { SegmentedControl } from '@/components/SegmentedControl';
import { HistoryView } from '@/components/dashboard/HistoryView';
import { MonthView } from '@/components/dashboard/MonthView';
import { useUiStore } from '@expense-tracker/core/store/ui';

export default function DashboardScreen() {
  const view = useUiStore((s) => s.dashboardView);
  const setView = useUiStore((s) => s.setDashboardView);
  return (
    <Screen>
      <SegmentedControl
        options={[
          { value: 'month', label: 'Month' },
          { value: 'history', label: 'History' },
        ]}
        value={view}
        onChange={setView}
      />
      {view === 'month' ? <MonthView /> : <HistoryView />}
    </Screen>
  );
}
