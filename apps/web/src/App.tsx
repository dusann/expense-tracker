// Desktop shell: sidebar (Add expense + navigation) and the routed page. Global dialogs and the
// toast live here; press N anywhere (outside a text field) to add an expense. On a phone-sized
// window the sidebar gives way to the Android app's layout: a bottom tab bar with the round + in
// the middle and a floating camera button for Scan receipt.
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
import { Link, Navigate, NavLink, Route, Routes, useLocation } from 'react-router';

import { Button } from './components/Button';
import { ToastHost } from './components/ToastHost';
import { DialogHost } from './dialogs/DialogHost';
import { useCompact } from './hooks/useCompact';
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

/** Phone layout tabs, as in the Android app; the + sits between History and Entries. */
const TABS = [NAV[0], NAV[1], NAV[2], NAV[6]] as const;
/** Pages reached from Settings on a phone: the Settings tab stays selected on them. */
const UNDER_SETTINGS = ['/trips', '/recurring', '/categories', '/settings'];

function TabBar() {
  const { t } = useI18n();
  const open = useDialogs((s) => s.open);
  const { pathname } = useLocation();
  const link = ({ to, label, icon: Icon }: (typeof TABS)[number]) => {
    const active =
      to === '/settings'
        ? UNDER_SETTINGS.some((p) => pathname === p || pathname.startsWith(`${p}/`))
        : to === '/'
          ? pathname === '/'
          : pathname.startsWith(to);
    return (
      <Link
        key={to}
        to={to}
        className={`tab t-tab${active ? ' active' : ''}`}
        aria-current={active ? 'page' : undefined}
      >
        <Icon size={22} strokeWidth={1.5} aria-hidden />
        <span>{t(label)}</span>
      </Link>
    );
  };
  return (
    <nav className="tabbar" aria-label={t('shell.mainNav')}>
      {TABS.slice(0, 2).map(link)}
      <div className="tab">
        <button
          type="button"
          className="tab-add"
          aria-label={t('shell.addExpense')}
          aria-keyshortcuts="N"
          onClick={() => open({ kind: 'expense' })}
        >
          <Plus size={28} strokeWidth={2.25} aria-hidden />
        </button>
      </div>
      {TABS.slice(2).map(link)}
    </nav>
  );
}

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
  const compact = useCompact();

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
    <div className={compact ? 'shell compact' : 'shell'}>
      {compact ? null : (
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
      )}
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
      {compact ? (
        <>
          <button
            type="button"
            className="scan-fab"
            aria-label={t('receipts.scan')}
            onClick={() => open({ kind: 'scanReceipt' })}
          >
            <Camera size={22} strokeWidth={1.75} aria-hidden />
          </button>
          <TabBar />
        </>
      ) : null}
      <DialogHost />
      <ToastHost />
    </div>
  );
}
