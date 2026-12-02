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
  const rangeLabel = range === 'year' ? year : 'All time';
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
      <PageHeader title="History">
        <Segmented<HistoryRange>
          label="Period"
          options={[
            { value: 'year', label: `This year (${year})` },
            { value: 'all', label: 'All time' },
          ]}
          value={range}
          onChange={setRange}
        />
      </PageHeader>

      <div className="grid history-grid">
        <section className="card history-chart-card" aria-label="Monthly spending">
          <div className="history-top">
            <div className="history-kpi">
              <span className="t-meta muted">Monthly average</span>
              <span className="history-kpi-row">
                <span className="t-kpi">
                  {average === null ? '–' : formatAmount(roundToWhole(average))}
                </span>
                <span className="t-body muted">{currency}</span>
              </span>
            </div>
            <div className="history-filter">
              <SelectField
                label="Category"
                value={groupId ?? ALL}
                onChange={(value) => setGroupId(value === ALL ? null : value)}
                options={[
                  { value: ALL, label: 'All categories' },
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
                  title: `${formatPeriodLabel(m.key)}: ${formatAmount(m.totalMinor)} ${currency}`,
                  onClick: () => openMonth(m.key),
                })),
              ]}
              height={desktop.monthlyChart}
              gap={gap}
              radius={radius.input}
              average={average}
              label={`${rangeLabel}${averageText === null ? '' : `, average ${averageText}`}`}
            />
            {lettered ? (
              <div className="history-letters t-axis-small" style={{ gap }} aria-hidden>
                {padding.map((key) => (
                  <span key={key} />
                ))}
                {months.map((m) => (
                  <span key={m.key}>{formatMonthLetter(m.key)}</span>
                ))}
              </div>
            ) : (
              <div className="axis t-axis-small" aria-hidden>
                <span>{formatShortPeriod(months[0]!.key)}</span>
                <span>{formatShortPeriod(months[months.length - 1]!.key)}</span>
              </div>
            )}
          </div>
        </section>

        <Card title="Months" className="history-months">
          <ul className="list">
            {rows.map((m) => {
              const soFar = m.key === currentKey;
              const Arrow = m.change !== null && m.change < 0 ? ArrowDownRight : ArrowUpRight;
              const changeText =
                m.change !== null && m.change !== 0
                  ? `, ${Math.abs(m.change)}% ${m.change < 0 ? 'less' : 'more'} than the month before`
                  : '';
              return (
                <li key={m.key}>
                  <button
                    type="button"
                    className="row"
                    aria-label={`${formatPeriodLabel(m.key)}${soFar ? ', so far' : ''}, ${formatAmount(
                      m.totalMinor,
                    )} ${currency}${changeText}`}
                    title="Open this month"
                    onClick={() => openMonth(m.key)}
                  >
                    <span className="row-main">
                      <span className="t-row-title">{formatPeriodLabel(m.key)}</span>
                      {soFar ? <span className="t-meta muted">So far</span> : null}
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
