// Desktop shell: sidebar (Add expense + navigation) and the routed page. Global dialogs and the
// toast live here; press N anywhere (outside a text field) to add an expense.
import {
  CalendarRange,
  Camera,
  ChartColumn,
  LayoutDashboard,
  List,
  Plane,
  Plus,
  Repeat,
  Settings as SettingsIcon,
  Tags,
  Wallet,
} from 'lucide-react';
import { type MessageKey, useI18n } from '@expense-tracker/core/i18n';
import { useEffect } from 'react';
import { Navigate, NavLink, Route, Routes } from 'react-router';

import { Button } from './components/Button';
import { ToastHost } from './components/ToastHost';
import { DialogHost } from './dialogs/DialogHost';
import { CategoriesPage } from './pages/Categories';
import { EntriesPage } from './pages/Entries';
import { HistoryPage } from './pages/History';
import { OverviewPage } from './pages/Overview';
import { RecurringPage } from './pages/Recurring';
import { SettingsPage } from './pages/Settings';
import { TripPage } from './pages/Trip';
import { TripsPage } from './pages/Trips';
import { useDialogs } from './store/dialogs';

const NAV = [
  { to: '/', label: 'shell.overview', icon: LayoutDashboard },
  { to: '/history', label: 'shell.history', icon: ChartColumn },
  { to: '/entries', label: 'shell.entries', icon: List },
  { to: '/trips', label: 'shell.trips', icon: Plane },
  { to: '/recurring', label: 'shell.recurring', icon: Repeat },
  { to: '/categories', label: 'shell.categories', icon: Tags },
  { to: '/settings', label: 'shell.settings', icon: SettingsIcon },
] as const satisfies readonly { to: string; label: MessageKey; icon: unknown }[];

function isTyping(target: EventTarget | null) {
  return (
    target instanceof HTMLElement &&
    (target.isContentEditable || ['INPUT', 'TEXTAREA', 'SELECT'].includes(target.tagName))
  );
}

export function App() {
  const { t } = useI18n();
  const open = useDialogs((s) => s.open);
  const dialog = useDialogs((s) => s.dialog);

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.key.toLowerCase() !== 'n' || event.metaKey || event.ctrlKey || event.altKey) return;
      if (isTyping(event.target) || dialog) return;
      event.preventDefault();
      open({ kind: 'expense' });
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, dialog]);

  return (
    <div className="shell">
      <aside className="sidebar">
        <div className="brand">
          <span className="brand-mark" aria-hidden>
            <Wallet size={20} strokeWidth={1.75} />
          </span>
          <span className="t-row-title-strong">Expense Tracker</span>
        </div>
        <Button
          icon={Plus}
          large
          onClick={() => open({ kind: 'expense' })}
          aria-keyshortcuts="N"
          title={t('shell.addExpenseShortcut')}
        >
          {t('shell.addExpense')}
        </Button>
        <Button variant="secondary" icon={Camera} onClick={() => open({ kind: 'scanReceipt' })}>
          {t('receipts.scan')}
        </Button>
        <nav className="nav" aria-label={t('shell.mainNav')}>
          {NAV.map(({ to, label, icon: Icon }) => (
            <NavLink
              key={to}
              to={to}
              end={to === '/'}
              className={({ isActive }) => `nav-link t-body${isActive ? ' active' : ''}`}
              aria-label={t(label)}
            >
              <Icon size={20} strokeWidth={1.75} aria-hidden />
              <span>{t(label)}</span>
            </NavLink>
          ))}
        </nav>
        <p className="sidebar-foot t-small muted">
          <CalendarRange size={14} aria-hidden /> {t('shell.dataStaysHere')}
        </p>
      </aside>
      <main className="content">
        <Routes>
          <Route path="/" element={<OverviewPage />} />
          <Route path="/history" element={<HistoryPage />} />
          <Route path="/entries" element={<EntriesPage />} />
          <Route path="/trips" element={<TripsPage />} />
          <Route path="/trips/:id" element={<TripPage />} />
          <Route path="/recurring" element={<RecurringPage />} />
          <Route path="/categories" element={<CategoriesPage />} />
          <Route path="/settings" element={<SettingsPage />} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </main>
      <DialogHost />
      <ToastHost />
    </div>
  );
}
