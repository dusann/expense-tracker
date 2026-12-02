// F7 Monthly history: this year (or all time) as bars with the monthly average, and the month list
// with change vs. the month before. Clicking a month (bar or row) opens it on Overview.
import '@/styles/history.css';

import { firstExpenseDay } from '@expense-tracker/core/db/export';
import { getCurrency, listGroups, periodTotal } from '@expense-tracker/core/db/repository';
import {
  historyPeriods,
  monthlyAverage,
  percentChange,
} from '@expense-tracker/core/domain/aggregates';
import { useDbQuery } from '@expense-tracker/core/hooks/useDbQuery';
import { useSelectedPeriod } from '@expense-tracker/core/hooks/useSelectedPeriod';
import { useI18n } from '@expense-tracker/core/i18n';
import {
  formatMonthLetter,
  formatPeriodLabel,
  formatShortPeriod,
  parseLocalIso,
  periodKeyFor,
  periodRange,
  shiftPeriod,
} from '@expense-tracker/core/lib/dates';
import { formatAmount, roundToWhole } from '@expense-tracker/core/lib/money';
import { type HistoryRange, useUiStore } from '@expense-tracker/core/store/ui';
import { desktop, radius, size, space } from '@expense-tracker/core/theme/tokens';
import { ArrowDownRight, ArrowUpRight } from 'lucide-react';
import { useNavigate } from 'react-router';

import { BarChart } from '@/components/BarChart';
import { Card } from '@/components/Card';
import { SelectField } from '@/components/Fields';
import { PageHeader } from '@/components/PageHeader';
import { Segmented } from '@/components/Segmented';

/** Up to this many bars get a letter each; longer (all-time) charts show only both ends. */
const LETTERED_BARS = 12;
/** SelectField options are strings; this one stands for "no filter". */
const ALL = 'all';

export function HistoryPage() {
  const now = new Date();
  const navigate = useNavigate();
  const { t, locale } = useI18n();
  const { currentKey, monthStartDay, goTo } = useSelectedPeriod(now);
  const groupId = useUiStore((s) => s.historyGroupId);
  const setGroupId = useUiStore((s) => s.setHistoryGroupId);
  const range = useUiStore((s) => s.historyRange);
  const setRange = useUiStore((s) => s.setHistoryRange);

  const groups = useDbQuery(listGroups);
  const data = useDbQuery((db) => {
    const firstDay = firstExpenseDay(db);
    const firstKey = firstDay
      ? periodKeyFor(parseLocalIso(`${firstDay}T00:00:00`), monthStartDay)
      : null;
    const keys = historyPeriods(range, currentKey, firstKey);
    return {
      currency: getCurrency(db),
      // One extra month so the oldest row can show its change too.
      months: [shiftPeriod(keys[0]!, -1), ...keys].map((key) => ({
        key,
        totalMinor: periodTotal(db, periodRange(key, monthStartDay), groupId ?? undefined),
      })),
    };
  });

  const { currency } = data;
  const months = data.months.slice(1);
  const average = monthlyAverage(months, currentKey);
  const rows = months
    .map((m, i) => ({ ...m, change: percentChange(m.totalMinor, data.months[i]!.totalMinor) }))
    .reverse();
  const year = currentKey.slice(0, 4);
  const rangeLabel = range === 'year' ? year : t('common.allTime');
  const lettered = months.length <= LETTERED_BARS;
  const gap = lettered ? space.md : space.xs / 2;
  // A short series keeps 12 slots (empty on the left) so bars don't stretch.
  const padding = Array.from(
    { length: Math.max(0, LETTERED_BARS - months.length) },
    (_, i) => `pad-${i}`,
  );
  const averageText =
    average === null ? null : `${formatAmount(roundToWhole(average))} ${currency}`;

  const openMonth = (key: string) => {
    goTo(key);
    void navigate('/');
  };

  return (
    <div className="page">
      <PageHeader title={t('history.title')}>
        <Segmented<HistoryRange>
          label={t('history.period')}
          options={[
            { value: 'year', label: t('history.thisYear', { year }) },
            { value: 'all', label: t('common.allTime') },
          ]}
          value={range}
          onChange={setRange}
        />
      </PageHeader>

      <div className="grid history-grid">
        <section className="card history-chart-card" aria-label={t('history.monthlySpending')}>
          <div className="history-top">
            <div className="history-kpi">
              <span className="t-meta muted">{t('history.monthlyAverage')}</span>
              <span className="history-kpi-row">
                <span className="t-kpi">
                  {average === null ? '–' : formatAmount(roundToWhole(average))}
                </span>
                <span className="t-body muted">{currency}</span>
              </span>
            </div>
            <div className="history-filter">
              <SelectField
                label={t('common.category')}
                value={groupId ?? ALL}
                onChange={(value) => setGroupId(value === ALL ? null : value)}
                options={[
                  { value: ALL, label: t('common.allCategories') },
                  ...groups.map((g) => ({ value: g.id, label: g.name })),
                ]}
              />
            </div>
          </div>
          <div className="history-chart">
            <BarChart
              bars={[
                ...padding.map((key) => ({ key, value: 0, empty: true })),
                ...months.map((m) => ({
                  key: m.key,
                  value: m.totalMinor,
                  highlight: m.key === currentKey,
                  title: `${formatPeriodLabel(m.key, locale)}: ${formatAmount(m.totalMinor)} ${currency}`,
                  onClick: () => openMonth(m.key),
                })),
              ]}
              height={desktop.monthlyChart}
              gap={gap}
              radius={radius.input}
              average={average}
              label={
                averageText === null
                  ? rangeLabel
                  : t('history.chartLabel', { range: rangeLabel, amount: averageText })
              }
            />
            {lettered ? (
              <div className="history-letters t-axis-small" style={{ gap }} aria-hidden>
                {padding.map((key) => (
                  <span key={key} />
                ))}
                {months.map((m) => (
                  <span key={m.key}>{formatMonthLetter(m.key, locale)}</span>
                ))}
              </div>
            ) : (
              <div className="axis t-axis-small" aria-hidden>
                <span>{formatShortPeriod(months[0]!.key, locale)}</span>
                <span>{formatShortPeriod(months[months.length - 1]!.key, locale)}</span>
              </div>
            )}
          </div>
        </section>

        <Card title={t('history.months')} className="history-months">
          <ul className="list">
            {rows.map((m) => {
              const soFar = m.key === currentKey;
              const Arrow = m.change !== null && m.change < 0 ? ArrowDownRight : ArrowUpRight;
              const monthLabel = formatPeriodLabel(m.key, locale);
              const label = t(soFar ? 'history.monthSoFarLabel' : 'history.monthLabel', {
                month: monthLabel,
                amount: `${formatAmount(m.totalMinor)} ${currency}`,
              });
              return (
                <li key={m.key}>
                  <button
                    type="button"
                    className="row"
                    aria-label={
                      m.change !== null && m.change !== 0
                        ? `${label}, ${t(
                            m.change < 0 ? 'history.lessThanBefore' : 'history.moreThanBefore',
                            { percent: Math.abs(m.change) },
                          )}`
                        : label
                    }
                    title={t('history.openMonth')}
                    onClick={() => openMonth(m.key)}
                  >
                    <span className="row-main">
                      <span className="t-row-title">{monthLabel}</span>
                      {soFar ? <span className="t-meta muted">{t('common.soFar')}</span> : null}
                    </span>
                    {m.change !== null ? (
                      <span className="history-change t-small-number muted">
                        {m.change !== 0 ? (
                          <Arrow size={size.iconSmall} strokeWidth={1.75} aria-hidden />
                        ) : null}
                        {Math.abs(m.change)}%
                      </span>
                    ) : null}
                    <span className="t-row-amount amount-col">{formatAmount(m.totalMinor)}</span>
                  </button>
                </li>
              );
            })}
          </ul>
        </Card>
      </div>
    </div>
  );
}
