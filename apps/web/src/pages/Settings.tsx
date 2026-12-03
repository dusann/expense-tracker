// Settings: categories, recurring and trips; currency, month start and language; Excel export,
// backup and restore. Same copy as the mobile screen, except web downloads files instead of
// sharing them.
import '@/styles/settings.css';

import { type Backup, backupErrorText, InvalidBackupError } from '@expense-tracker/core/db/backup';
import { categoryTree } from '@expense-tracker/core/db/categories';
import { getDb } from '@expense-tracker/core/db/client';
import { setLanguage } from '@expense-tracker/core/db/language';
import {
  receiptDefaultCategory,
  setReceiptDefaultCategory,
} from '@expense-tracker/core/db/receipts';
import { recurringOverview } from '@expense-tracker/core/db/recurring';
import {
  getCurrency,
  getMonthStartDay,
  listGroups,
  setMonthStartDay,
  setSetting,
} from '@expense-tracker/core/db/repository';
import { getActiveTrip } from '@expense-tracker/core/db/trips';
import { useDbQuery } from '@expense-tracker/core/hooks/useDbQuery';
import {
  currentLocale,
  isLanguage,
  LANGUAGES,
  t as tNow,
  useI18n,
} from '@expense-tracker/core/i18n';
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
  Languages,
  type LucideIcon,
  Plane,
  ReceiptText,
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
  const { t, language, locale } = useI18n();
  const showToast = useUiStore((s) => s.showToast);
  const [exporting, setExporting] = useState(false);
  const [pendingRestore, setPendingRestore] = useState<Backup | null>(null);

  const data = useDbQuery((db) => ({
    groups: categoryTree(db).filter((g) => !g.archived).length,
    recurring: recurringOverview(db).monthlyTotalMinor,
    currency: getCurrency(db),
    monthStartDay: getMonthStartDay(db),
    activeTrip: getActiveTrip(db)?.name,
    receiptCategory: receiptDefaultCategory(db) ?? '',
    chipGroups: listGroups(db),
  }));

  const backUp = () => {
    try {
      showToast({ message: t('settings.downloaded', { fileName: runBackup() }) });
    } catch (error) {
      showToast({ message: t('settings.backupFailed', { error: errorText(error) }) });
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
            ? t('settings.cantRestore', { reason: backupErrorText(error, language) })
            : t('settings.cantReadFile', { error: errorText(error) }),
      });
    }
  };

  const restore = () => {
    if (!pendingRestore) return;
    applyBackup(pendingRestore);
    setPendingRestore(null);
    // The backup may have switched the language, so translate after restoring.
    showToast({
      message: tNow('settings.restored', {
        date: formatDayMonth(pendingRestore.createdAt, currentLocale()),
      }),
    });
  };

  return (
    <div className="page settings-page">
      <PageHeader title={t('settings.title')} />

      <div className="settings-grid">
        <Card title={t('settings.categories')}>
          <div className="list">
            <LinkRow
              icon={Tag}
              label={t('settings.manageCategories')}
              value={t('settings.categoryCount', { count: data.groups })}
              to="/categories"
            />
            <LinkRow
              icon={Repeat}
              label={t('settings.recurring')}
              value={t('settings.perMonthShort', { amount: formatAmount(data.recurring) })}
              to="/recurring"
            />
            <LinkRow
              icon={Plane}
              label={t('settings.trips')}
              value={data.activeTrip ?? t('settings.noActiveTrip')}
              to="/trips"
            />
          </div>
        </Card>

        <Card title={t('settings.preferences')}>
          <div className="list">
            <SelectRow icon={CircleDollarSign} label={t('settings.currency')}>
              {(id) => (
                <select
                  id={id}
                  className="select settings-select"
                  value={data.currency}
                  onChange={(event) => {
                    const currency = event.target.value;
                    setSetting(getDb(), 'currency', currency);
                    showToast({ message: t('settings.currencySet', { currency }) });
                  }}
                >
                  {CURRENCIES.map((c) => (
                    <option key={c.value} value={c.value}>
                      {c.label} · {t(c.description)}
                    </option>
                  ))}
                </select>
              )}
            </SelectRow>
            <SelectRow icon={Calendar} label={t('settings.monthStartsOn')}>
              {(id) => (
                <select
                  id={id}
                  className="select settings-select"
                  value={data.monthStartDay}
                  onChange={(event) => {
                    const day = Number(event.target.value);
                    setMonthStartDay(getDb(), day);
                    showToast({
                      message: t('settings.monthStartSet', { ordinal: ordinal(day, locale) }),
                    });
                  }}
                >
                  {DAYS.map((day) => (
                    <option key={day} value={day}>
                      {t('settings.day', { day })}
                    </option>
                  ))}
                </select>
              )}
            </SelectRow>
            <SelectRow icon={Languages} label={t('settings.language')}>
              {(id) => (
                <select
                  id={id}
                  className="select settings-select"
                  value={language}
                  onChange={(event) => {
                    const value = event.target.value;
                    if (isLanguage(value)) setLanguage(getDb(), value);
                  }}
                >
                  {LANGUAGES.map((l) => (
                    <option key={l.value} value={l.value} lang={l.value}>
                      {l.label}
                    </option>
                  ))}
                </select>
              )}
            </SelectRow>
            <SelectRow icon={ReceiptText} label={t('settings.receiptCategory')}>
              {(id) => (
                <select
                  id={id}
                  className="select settings-select"
                  value={data.receiptCategory}
                  onChange={(event) =>
                    setReceiptDefaultCategory(getDb(), event.target.value || null)
                  }
                >
                  {/* '' = Uncategorized. Groups only, like the expense dialog's chips. */}
                  <option value="">{t('common.uncategorized')}</option>
                  {data.chipGroups.map((g) => (
                    <option key={g.id} value={g.id}>
                      {g.name}
                    </option>
                  ))}
                </select>
              )}
            </SelectRow>
          </div>
        </Card>

        <Card title={t('settings.data')} className="settings-data">
          <div className="list">
            <ActionRow
              icon={FileSpreadsheet}
              label={t('settings.exportToExcel')}
              hint={t('settings.exportHint')}
              onClick={() => setExporting(true)}
            />
            <ActionRow
              icon={Upload}
              label={t('settings.backUp')}
              hint={t('settings.backUpHint')}
              onClick={backUp}
            />
            <ActionRow
              icon={Download}
              label={t('settings.restore')}
              hint={t('settings.restoreHint')}
              onClick={() => void chooseBackup()}
            />
          </div>
        </Card>
      </div>

      <p className="settings-footer t-small muted">{t('settings.footerBrowser', { version })}</p>

      {exporting ? <ExportDialog onClose={() => setExporting(false)} /> : null}
      {pendingRestore ? (
        <Dialog title={t('settings.restoreTitle')} onClose={() => setPendingRestore(null)}>
          <p className="t-input muted">
            {t('settings.restoreMessage', {
              date: formatDayMonth(pendingRestore.createdAt, locale),
              count: pendingRestore.expenses.length,
            })}
          </p>
          <div className="dialog-actions">
            <Button variant="secondary" onClick={() => setPendingRestore(null)}>
              {t('common.cancel')}
            </Button>
            <Button variant="danger" onClick={restore}>
              {t('settings.replaceAllData')}
            </Button>
          </div>
        </Dialog>
      ) : null}
    </div>
  );
}
