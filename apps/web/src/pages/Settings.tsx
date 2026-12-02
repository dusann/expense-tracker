// Settings: categories, recurring and trips; currency and month start; Excel export, backup and
// restore. Same copy as the mobile screen, except web downloads files instead of sharing them.
import '@/styles/settings.css';

import { type Backup, InvalidBackupError } from '@expense-tracker/core/db/backup';
import { categoryTree } from '@expense-tracker/core/db/categories';
import { getDb } from '@expense-tracker/core/db/client';
import { recurringOverview } from '@expense-tracker/core/db/recurring';
import {
  getCurrency,
  getMonthStartDay,
  setMonthStartDay,
  setSetting,
} from '@expense-tracker/core/db/repository';
import { getActiveTrip } from '@expense-tracker/core/db/trips';
import { useDbQuery } from '@expense-tracker/core/hooks/useDbQuery';
import { CURRENCIES } from '@expense-tracker/core/lib/currencies';
import { formatDayMonth, ordinal } from '@expense-tracker/core/lib/dates';
import { formatAmount } from '@expense-tracker/core/lib/money';
import { useUiStore } from '@expense-tracker/core/store/ui';
import {
  Calendar,
  ChevronRight,
  CircleDollarSign,
  Download,
  FileSpreadsheet,
  type LucideIcon,
  Plane,
  Repeat,
  Tag,
  Upload,
} from 'lucide-react';
import { type ReactNode, useId, useState } from 'react';
import { Link } from 'react-router';

import { version } from '../../package.json';

import { Button } from '@/components/Button';
import { Card } from '@/components/Card';
import { Dialog } from '@/components/Dialog';
import { PageHeader } from '@/components/PageHeader';
import { ExportDialog } from '@/dialogs/ExportDialog';
import { applyBackup, pickBackup, runBackup } from '@/lib/backup';

const DAYS = Array.from({ length: 28 }, (_, i) => i + 1);

const errorText = (error: unknown) => (error instanceof Error ? error.message : String(error));

function RowIcon({ icon: Icon }: { icon: LucideIcon }) {
  return (
    <span className="icon-tile">
      <Icon size={18} strokeWidth={1.75} aria-hidden />
    </span>
  );
}

function LinkRow({
  icon,
  label,
  value,
  to,
}: {
  icon: LucideIcon;
  label: string;
  value: string;
  to: string;
}) {
  return (
    <Link to={to} className="settings-row" aria-label={`${label}, ${value}`}>
      <RowIcon icon={icon} />
      <span className="row-main t-row-title">{label}</span>
      <span className="settings-value t-body muted">{value}</span>
      <ChevronRight size={18} className="muted" aria-hidden />
    </Link>
  );
}

function ActionRow({
  icon,
  label,
  hint,
  onClick,
}: {
  icon: LucideIcon;
  label: string;
  hint: string;
  onClick: () => void;
}) {
  const id = useId();
  return (
    <button
      type="button"
      className="settings-row"
      aria-labelledby={`${id}-label`}
      aria-describedby={`${id}-hint`}
      onClick={onClick}
    >
      <RowIcon icon={icon} />
      <span className="row-main">
        <span id={`${id}-label`} className="t-row-title">
          {label}
        </span>
        <span id={`${id}-hint`} className="t-meta muted">
          {hint}
        </span>
      </span>
      <ChevronRight size={18} className="muted" aria-hidden />
    </button>
  );
}

function SelectRow({
  icon,
  label,
  children,
}: {
  icon: LucideIcon;
  label: string;
  children: (id: string) => ReactNode;
}) {
  const id = useId();
  return (
    <div className="settings-row settings-row-static">
      <RowIcon icon={icon} />
      <label htmlFor={id} className="row-main t-row-title">
        {label}
      </label>
      {children(id)}
    </div>
  );
}

export function SettingsPage() {
  const showToast = useUiStore((s) => s.showToast);
  const [exporting, setExporting] = useState(false);
  const [pendingRestore, setPendingRestore] = useState<Backup | null>(null);

  const data = useDbQuery((db) => ({
    groups: categoryTree(db).filter((g) => !g.archived).length,
    recurring: recurringOverview(db).monthlyTotalMinor,
    currency: getCurrency(db),
    monthStartDay: getMonthStartDay(db),
    activeTrip: getActiveTrip(db)?.name,
  }));

  const backUp = () => {
    try {
      showToast({ message: `Downloaded ${runBackup()}` });
    } catch (error) {
      showToast({ message: `Backup failed: ${errorText(error)}` });
    }
  };

  const chooseBackup = async () => {
    try {
      const backup = await pickBackup();
      if (backup) setPendingRestore(backup);
    } catch (error) {
      showToast({
        message:
          error instanceof InvalidBackupError
            ? `Can’t restore: ${error.message}`
            : `Couldn’t read the file: ${errorText(error)}`,
      });
    }
  };

  const restore = () => {
    if (!pendingRestore) return;
    applyBackup(pendingRestore);
    setPendingRestore(null);
    showToast({ message: `Restored the backup from ${formatDayMonth(pendingRestore.createdAt)}` });
  };

  return (
    <div className="page settings-page">
      <PageHeader title="Settings" />

      <div className="settings-grid">
        <Card title="Categories">
          <div className="list">
            <LinkRow
              icon={Tag}
              label="Manage categories"
              value={`${data.groups} ${data.groups === 1 ? 'category' : 'categories'}`}
              to="/categories"
            />
            <LinkRow
              icon={Repeat}
              label="Recurring expenses"
              value={`${formatAmount(data.recurring)} / mo`}
              to="/recurring"
            />
            <LinkRow
              icon={Plane}
              label="Trips"
              value={data.activeTrip ?? 'None active'}
              to="/trips"
            />
          </div>
        </Card>

        <Card title="Preferences">
          <div className="list">
            <SelectRow icon={CircleDollarSign} label="Currency">
              {(id) => (
                <select
                  id={id}
                  className="select settings-select"
                  value={data.currency}
                  onChange={(event) => {
                    const currency = event.target.value;
                    setSetting(getDb(), 'currency', currency);
                    showToast({
                      message: `Currency set to ${currency}. Amounts aren’t converted.`,
                    });
                  }}
                >
                  {CURRENCIES.map((c) => (
                    <option key={c.value} value={c.value}>
                      {c.label} · {c.description}
                    </option>
                  ))}
                </select>
              )}
            </SelectRow>
            <SelectRow icon={Calendar} label="Month starts on">
              {(id) => (
                <select
                  id={id}
                  className="select settings-select"
                  value={data.monthStartDay}
                  onChange={(event) => {
                    const day = Number(event.target.value);
                    setMonthStartDay(getDb(), day);
                    showToast({ message: `Months now start on the ${ordinal(day)}` });
                  }}
                >
                  {DAYS.map((day) => (
                    <option key={day} value={day}>
                      Day {day}
                    </option>
                  ))}
                </select>
              )}
            </SelectRow>
          </div>
        </Card>

        <Card title="Data" className="settings-data">
          <div className="list">
            <ActionRow
              icon={FileSpreadsheet}
              label="Export to Excel"
              hint="A workbook with a summary, months and every entry"
              onClick={() => setExporting(true)}
            />
            <ActionRow
              icon={Upload}
              label="Back up to file"
              hint="Downloads a copy of all your data (JSON)"
              onClick={backUp}
            />
            <ActionRow
              icon={Download}
              label="Restore from backup"
              hint="Replaces all data with a backup file"
              onClick={() => void chooseBackup()}
            />
          </div>
        </Card>
      </div>

      <p className="settings-footer t-small muted">
        Version {version} · Data stays in this browser
      </p>

      {exporting ? <ExportDialog onClose={() => setExporting(false)} /> : null}
      {pendingRestore ? (
        <Dialog title="Restore from backup?" onClose={() => setPendingRestore(null)}>
          <p className="t-input muted">
            Everything in the app is replaced by the backup from{' '}
            {formatDayMonth(pendingRestore.createdAt)} ({pendingRestore.expenses.length}{' '}
            {pendingRestore.expenses.length === 1 ? 'expense' : 'expenses'}). This can’t be undone.
          </p>
          <div className="dialog-actions">
            <Button variant="secondary" onClick={() => setPendingRestore(null)}>
              Cancel
            </Button>
            <Button variant="danger" onClick={restore}>
              Replace all data
            </Button>
          </div>
        </Dialog>
      ) : null}
    </div>
  );
}
