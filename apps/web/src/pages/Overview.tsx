// Overview: mobile's Home and Month dashboard side by side. The month's total with comparisons and
// budget, spending by category (donut + list with Sum), daily spending, and recent entries.
import { backupIsDue } from '@expense-tracker/core/db/backup';
import { getBudget } from '@expense-tracker/core/db/budgets';
import { firstExpenseDay } from '@expense-tracker/core/db/export';
import { generatedSummary } from '@expense-tracker/core/db/recurring';
import {
  dailyTotals,
  getCurrency,
  getSetting,
  groupTotals,
  listExpenses,
  periodTotal,
} from '@expense-tracker/core/db/repository';
import { getActiveTrip, tripSummary } from '@expense-tracker/core/db/trips';
import {
  comparisonRanges,
  dailySeries,
  lastPeriods,
  monthlyAverage,
  percentChange,
  percentShares,
} from '@expense-tracker/core/domain/aggregates';
import { useDbQuery } from '@expense-tracker/core/hooks/useDbQuery';
import { useSelectedPeriod } from '@expense-tracker/core/hooks/useSelectedPeriod';
import { useI18n } from '@expense-tracker/core/i18n';
import {
  formatMonthName,
  formatPeriodLabel,
  formatShortDate,
  parseLocalIso,
  periodRange,
  shiftPeriod,
} from '@expense-tracker/core/lib/dates';
import { formatAmount, roundToWhole } from '@expense-tracker/core/lib/money';
import { useUiStore } from '@expense-tracker/core/store/ui';
import { desktop, groupColors, radius } from '@expense-tracker/core/theme/tokens';
import { ChevronRight, CloudDownload, Heart, Plane } from 'lucide-react';
import { useNavigate } from 'react-router';

import { BarChart } from '@/components/BarChart';
import { BudgetBar } from '@/components/BudgetBar';
import { IconButton } from '@/components/Button';
import { Card } from '@/components/Card';
import { ChangePill } from '@/components/ChangePill';
import { Donut } from '@/components/Donut';
import { ExpenseRow } from '@/components/ExpenseRow';
import { GroupDot } from '@/components/GroupDot';
import { MonthSwitcher } from '@/components/MonthSwitcher';
import { PageHeader } from '@/components/PageHeader';
import { Tooltip } from '@/components/Tooltip';
import { runBackup } from '@/lib/backup';
import { useDialogs } from '@/store/dialogs';

const RECENT_COUNT = 6;
const AVERAGE_MONTHS = 12;
const DAY_MS = 86_400_000;

export function OverviewPage() {
  const now = new Date();
  const navigate = useNavigate();
  const { t, locale } = useI18n();
  const { key, isCurrent, monthStartDay, goTo } = useSelectedPeriod(now);
  const open = useDialogs((s) => s.open);
  const showToast = useUiStore((s) => s.showToast);
  const setHistoryGroupId = useUiStore((s) => s.setHistoryGroupId);

  const data = useDbQuery((db) => {
    const range = periodRange(key, monthStartDay);
    const compare = comparisonRanges(key, monthStartDay, now);
    return {
      range,
      currency: getCurrency(db),
      total: periodTotal(db, range),
      budget: getBudget(db, key),
      change: periodTotal(db, periodRange(compare.previousKey, monthStartDay))
        ? percentChange(periodTotal(db, compare.current), periodTotal(db, compare.previous))
        : null, // hidden when the previous month has no data
      // Average of the 12 months before this one (from the first with data); null without history.
      average: monthlyAverage(
        lastPeriods(shiftPeriod(key, -1), AVERAGE_MONTHS).map((k) => ({
          key: k,
          totalMinor: periodTotal(db, periodRange(k, monthStartDay)),
        })),
        key,
      ),
      compare,
      groups: groupTotals(db, range),
      // Recurring bills land on the 1st and would dwarf everyday spending.
      daily: dailyTotals(db, range, { withoutRecurring: true }),
      recent: listExpenses(db, range, { limit: RECENT_COUNT }),
      recurring: generatedSummary(db, key),
      lastBackupAt: getSetting(db, 'last_backup_at'),
      firstDay: firstExpenseDay(db),
      trip: (() => {
        const active = getActiveTrip(db);
        return active ? tripSummary(db, active.id, now) : undefined;
      })(),
    };
  });

  const { currency } = data;
  const previousName = formatMonthName(data.compare.previousKey, locale);
  const monthName = formatMonthName(key, locale);
  const totalLabel = isCurrent
    ? t('overview.spentThisMonth')
    : t('overview.spentIn', { month: monthName });
  const partial = data.compare.partial;
  const previousText =
    data.change === null
      ? null
      : data.change === 0
        ? t(partial ? 'overview.sameAsSoFar' : 'overview.sameAs', { month: previousName })
        : t(
            data.change < 0
              ? partial
                ? 'overview.lessThanSoFar'
                : 'overview.lessThan'
              : partial
                ? 'overview.moreThanSoFar'
                : 'overview.moreThan',
            { percent: Math.abs(data.change), month: previousName },
          );
  const vsAverage = data.average ? percentChange(data.total, data.average) : null;
  const averageText =
    vsAverage === null
      ? null
      : vsAverage === 0
        ? t('overview.sameAsAverage')
        : t(vsAverage < 0 ? 'overview.belowAverage' : 'overview.aboveAverage', {
            percent: Math.abs(vsAverage),
          });
  const averageTip =
    vsAverage === null || data.average === null
      ? null
      : t('overview.averageTip', {
          average: `${formatAmount(roundToWhole(data.average))} ${currency}`,
          comparison: t(
            vsAverage === 0
              ? 'overview.tipSame'
              : vsAverage < 0
                ? 'overview.tipBelow'
                : 'overview.tipAbove',
            {
              period: isCurrent
                ? t('overview.tipThisMonth')
                : t('overview.tipMonth', { month: monthName }),
              total: `${formatAmount(data.total)} ${currency}`,
              percent: Math.abs(vsAverage),
            },
          ),
        });

  const shares = percentShares(data.groups.map((g) => g.totalMinor));
  const rows = data.groups.map((g, i) => ({
    ...g,
    name: g.name ?? t('common.uncategorized'),
    share: shares[i] ?? 0,
  }));
  const series = dailySeries(data.range, data.daily, now);
  const dailySum = series.reduce((sum, d) => sum + d.totalMinor, 0);
  const perDay = series.length > 0 ? roundToWhole(dailySum / series.length) : 0;
  const needsAmount = isCurrent ? data.recurring.needsAmount.length : 0;
  const backupDue = isCurrent && backupIsDue(data.lastBackupAt, data.firstDay, now);
  const daysSinceBackup = data.lastBackupAt
    ? Math.floor((now.getTime() - parseLocalIso(data.lastBackupAt).getTime()) / DAY_MS)
    : null;

  return (
    <div className="page">
      <PageHeader title={t('overview.title')}>
        <MonthSwitcher
          label={formatPeriodLabel(key, locale)}
          onPrevious={() => goTo(shiftPeriod(key, -1))}
          onNext={() => goTo(shiftPeriod(key, 1))}
          nextDisabled={isCurrent}
        />
        <IconButton
          icon={Heart}
          label={t('overview.support')}
          className="support-btn"
          onClick={() => open({ kind: 'support' })}
        />
      </PageHeader>

      {needsAmount > 0 || data.trip || backupDue ? (
        <div className="banners">
          {needsAmount > 0 ? (
            <button
              type="button"
              className="banner banner-recurring"
              aria-label={t('overview.needsAmountLabel', { count: needsAmount })}
              onClick={() => open({ kind: 'needsAmount' })}
            >
              <span className="count-badge t-tag">{needsAmount}</span>
              <span className="t-body">
                {needsAmount === 1 ? t('overview.fillInOne') : t('overview.fillInMany')}
              </span>
              <ChevronRight size={18} aria-hidden />
            </button>
          ) : null}
          {data.trip ? (
            <button
              type="button"
              className="banner banner-trip"
              onClick={() => void navigate(`/trips/${data.trip!.trip.id}`)}
            >
              <Plane size={18} aria-hidden />
              <span className="row-main">
                <span className="t-row-title-strong">{data.trip.trip.name}</span>
                <span className="t-meta">
                  {t('overview.tripMeta', {
                    amount: `${formatAmount(data.trip.totalMinor)} ${currency}`,
                    day: data.trip.days,
                  })}
                </span>
              </span>
              <ChevronRight size={18} aria-hidden />
            </button>
          ) : null}
          {backupDue ? (
            <button
              type="button"
              className="banner banner-backup"
              onClick={() =>
                showToast({ message: t('overview.downloaded', { file: runBackup() }) })
              }
            >
              <CloudDownload size={18} aria-hidden />
              <span className="row-main">
                <span className="t-row-title-strong">{t('overview.backUp')}</span>
                <span className="t-meta muted">
                  {daysSinceBackup === null
                    ? t('overview.noBackupYetWeb')
                    : t('overview.lastBackup', { count: daysSinceBackup })}
                </span>
              </span>
              <span className="t-body link-text">{t('overview.downloadBackup')}</span>
            </button>
          ) : null}
        </div>
      ) : null}

      <div className="grid grid-main-side">
        <section className="total-card" aria-label={totalLabel}>
          <span className="t-label total-label">{totalLabel}</span>
          <span className="total-row">
            <span className="t-hero">{formatAmount(data.total)}</span>
            <span className="t-currency muted">{currency}</span>
          </span>
          <span className="total-pills">
            {previousText !== null ? (
              <ChangePill change={data.change!} text={previousText} />
            ) : null}
            {averageText !== null && averageTip !== null ? (
              <Tooltip text={averageTip}>
                <ChangePill change={vsAverage!} text={averageText} />
              </Tooltip>
            ) : null}
          </span>
          <BudgetBar
            totalMinor={data.total}
            budgetMinor={data.budget}
            currency={currency}
            onPress={() => open({ kind: 'budget', month: key })}
          />
        </section>

        <Card
          title={t('overview.recent')}
          action={
            <button
              type="button"
              className="link-btn t-body"
              onClick={() => void navigate('/entries')}
            >
              {t('overview.seeAll')}
            </button>
          }
        >
          {data.recent.length === 0 ? (
            <p className="empty t-meta">
              {isCurrent
                ? t('overview.emptyThisMonthWeb')
                : t('overview.emptyMonth', { month: monthName })}
            </p>
          ) : (
            <div className="list">
              {data.recent.map((expense) => (
                <ExpenseRow
                  key={expense.id}
                  expense={expense}
                  now={now}
                  onOpen={() => open({ kind: 'expense', id: expense.id })}
                />
              ))}
            </div>
          )}
        </Card>
      </div>

      <div className="grid grid-2">
        <Card title={t('overview.byCategory')}>
          <div className="by-category">
            <Donut
              size={desktop.donut}
              segments={rows.map((g) => ({
                value: g.totalMinor,
                color: g.color ?? groupColors.uncategorized,
              }))}
              label={t('overview.byCategoryLabel', {
                list: rows.map((g) => `${g.name} ${g.share}%`).join(', '),
              })}
            >
              <span className="t-donut-center">{formatAmount(data.total)}</span>
              <span className="t-meta muted">{t('overview.currencySpent', { currency })}</span>
            </Donut>
            <div className="category-list">
              {rows.length === 0 ? (
                <p className="t-meta muted">{t('overview.noExpensesThisMonth')}</p>
              ) : (
                rows.map((g) => {
                  const content = (
                    <>
                      <GroupDot color={g.color} />
                      <span className="row-main t-row-title">{g.name}</span>
                      <span className="t-small-number muted">{g.share}%</span>
                      <span className="t-row-amount amount-col">{formatAmount(g.totalMinor)}</span>
                    </>
                  );
                  // Uncategorized has no category to filter Entries by.
                  return g.groupId ? (
                    <button
                      key={g.groupId}
                      type="button"
                      className="row row-compact"
                      aria-label={`${g.name}, ${g.share}%, ${formatAmount(g.totalMinor)} ${currency}`}
                      title={t('overview.showEntries')}
                      onClick={() => {
                        setHistoryGroupId(g.groupId);
                        void navigate(`/entries?group=${g.groupId}`);
                      }}
                    >
                      {content}
                    </button>
                  ) : (
                    <div key="uncategorized" className="row row-compact row-static">
                      {content}
                    </div>
                  );
                })
              )}
              <div
                className="sum-row row-compact"
                aria-label={t('overview.sumLabel', {
                  amount: `${formatAmount(data.total)} ${currency}`,
                })}
              >
                <span className="t-row-title-strong">{t('common.sum')}</span>
                <span className="t-sum-amount">{formatAmount(data.total)}</span>
              </div>
            </div>
          </div>
        </Card>

        <Card
          title={t('overview.dailySpending')}
          action={
            <span className="t-meta muted">
              {t('overview.perDayWithoutRecurring', {
                amount: `${formatAmount(perDay)} ${currency}`,
              })}
            </span>
          }
          padded
        >
          <BarChart
            bars={series.map((d) => ({
              key: d.day,
              value: d.totalMinor,
              highlight: d.isToday,
              title: `${formatShortDate(d.day, locale)}: ${formatAmount(d.totalMinor)} ${currency}`,
            }))}
            height={desktop.dailyChart}
            gap={3}
            radius={radius.input}
            average={perDay || null}
            label={t('overview.dailyLabelWeb', { amount: `${formatAmount(perDay)} ${currency}` })}
          />
          {series.length > 0 ? (
            <div className="axis t-axis">
              <span>{formatShortDate(series[0]!.day, locale)}</span>
              <span>
                {formatShortDate(series[Math.floor((series.length - 1) / 2)]!.day, locale)}
              </span>
              <span>{formatShortDate(series[series.length - 1]!.day, locale)}</span>
            </div>
          ) : null}
        </Card>
      </div>
    </div>
  );
}
