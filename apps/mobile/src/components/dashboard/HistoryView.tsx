// F7 Dashboard · History: this year (or all time) as bars with the monthly average, month list with change.
import { ArrowDownRight, ArrowUpRight, ChevronDown } from 'lucide-react-native';
import { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { BarChart } from '@/components/BarChart';
import { Card } from '@/components/Card';
import { OptionSheet } from '@/components/OptionSheet';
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
import { colors, opacity, radius, size, space, type } from '@expense-tracker/core/theme/tokens';

/** Up to this many bars get a letter each; longer (all-time) charts show only both ends. */
const LETTERED_BARS = 12;

export function HistoryView() {
  const now = new Date();
  const { t, locale } = useI18n();
  const { currentKey, monthStartDay, goTo } = useSelectedPeriod(now);
  const groupId = useUiStore((s) => s.historyGroupId);
  const setGroupId = useUiStore((s) => s.setHistoryGroupId);
  const setView = useUiStore((s) => s.setDashboardView);
  const range = useUiStore((s) => s.historyRange);
  const setRange = useUiStore((s) => s.setHistoryRange);
  const [pickerOpen, setPickerOpen] = useState(false);
  const [rangeOpen, setRangeOpen] = useState(false);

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

  const months = data.months.slice(1);
  const average = monthlyAverage(months, currentKey);
  const rows = months
    .map((m, i) => ({ ...m, change: percentChange(m.totalMinor, data.months[i]!.totalMinor) }))
    .reverse();
  const filterLabel = groups.find((g) => g.id === groupId)?.name ?? t('common.allCategories');
  const year = currentKey.slice(0, 4);
  const rangeLabel = range === 'year' ? year : t('common.allTime');
  const lettered = months.length <= LETTERED_BARS;
  // A short all-time series keeps 12 slots (empty on the left) so bars don't stretch.
  const padding = Array.from(
    { length: Math.max(0, LETTERED_BARS - months.length) },
    (_, i) => `pad-${i}`,
  );

  const openMonth = (key: string) => {
    goTo(key);
    setView('month');
  };

  return (
    <>
      <View style={styles.filterRow}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={t('history.periodLabel', { range: rangeLabel })}
          accessibilityHint={t('history.changesPeriod')}
          onPress={() => setRangeOpen(true)}
          hitSlop={{
            top: (size.touch - size.segment) / 2,
            bottom: (size.touch - size.segment) / 2,
          }}
          style={({ pressed }) => [styles.filter, pressed && { opacity: opacity.pressed }]}
        >
          <Text style={styles.filterText}>{rangeLabel}</Text>
          <ChevronDown size={size.iconSmall} color={colors.text} strokeWidth={1.5} />
        </Pressable>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={t('history.categoryLabel', { name: filterLabel })}
          accessibilityHint={t('history.changesCategory')}
          onPress={() => setPickerOpen(true)}
          hitSlop={{
            top: (size.touch - size.segment) / 2,
            bottom: (size.touch - size.segment) / 2,
          }}
          style={({ pressed }) => [styles.filter, pressed && { opacity: opacity.pressed }]}
        >
          <Text style={styles.filterText} numberOfLines={1}>
            {filterLabel}
          </Text>
          <ChevronDown size={size.iconSmall} color={colors.text} strokeWidth={1.5} />
        </Pressable>
      </View>

      <Card style={styles.chartCard}>
        <View style={styles.kpiBlock}>
          <Text style={styles.meta}>{t('history.monthlyAverage')}</Text>
          <View style={styles.kpiRow}>
            <Text style={styles.kpi}>
              {average === null ? '–' : formatAmount(roundToWhole(average))}
            </Text>
            <Text style={styles.kpiCurrency}>{data.currency}</Text>
          </View>
        </View>
        <View style={styles.chart}>
          <BarChart
            bars={[
              ...padding.map((key) => ({ key, value: 0, empty: true })),
              ...months.map((m) => ({
                key: m.key,
                value: m.totalMinor,
                highlight: m.key === currentKey,
              })),
            ]}
            height={size.monthlyChart}
            gap={lettered ? space.sm : space.xs / 2}
            radius={radius.input}
            average={average}
            accessibilityLabel={
              average === null
                ? rangeLabel
                : t('history.chartLabel', {
                    range: rangeLabel,
                    amount: `${formatAmount(roundToWhole(average))} ${data.currency}`,
                  })
            }
          />
          {lettered ? (
            <View style={styles.letters}>
              {padding.map((key) => (
                <Text key={key} style={styles.letter} />
              ))}
              {months.map((m) => (
                <Text key={m.key} style={styles.letter}>
                  {formatMonthLetter(m.key, locale)}
                </Text>
              ))}
            </View>
          ) : (
            <View style={styles.ends}>
              <Text style={styles.endLabel}>{formatShortPeriod(months[0]!.key, locale)}</Text>
              <Text style={styles.endLabel}>
                {formatShortPeriod(months[months.length - 1]!.key, locale)}
              </Text>
            </View>
          )}
        </View>
      </Card>

      <Card>
        {rows.map((m, i) => {
          const soFar = m.key === currentKey;
          const Arrow = m.change !== null && m.change < 0 ? ArrowDownRight : ArrowUpRight;
          const monthLabel = formatPeriodLabel(m.key, locale);
          const label = t(soFar ? 'history.monthSoFarLabel' : 'history.monthLabel', {
            month: monthLabel,
            amount: `${formatAmount(m.totalMinor)} ${data.currency}`,
          });
          return (
            <Pressable
              key={m.key}
              accessibilityRole="button"
              accessibilityLabel={
                m.change !== null && m.change !== 0
                  ? `${label}, ${t(
                      m.change < 0 ? 'history.lessThanBefore' : 'history.moreThanBefore',
                      { percent: Math.abs(m.change) },
                    )}`
                  : label
              }
              accessibilityHint={t('history.opensMonth')}
              onPress={() => openMonth(m.key)}
              style={({ pressed }) => [
                styles.monthRow,
                i > 0 && styles.divider,
                pressed && styles.pressed,
              ]}
            >
              <View style={styles.monthText}>
                <Text style={styles.monthName}>{monthLabel}</Text>
                {soFar ? <Text style={styles.soFar}>{t('common.soFar')}</Text> : null}
              </View>
              {m.change !== null ? (
                <View style={styles.change}>
                  {m.change !== 0 ? (
                    <Arrow size={14} color={colors.textSecondary} strokeWidth={1.5} />
                  ) : null}
                  <Text style={styles.changeText}>{Math.abs(m.change)}%</Text>
                </View>
              ) : null}
              <Text style={styles.amount} numberOfLines={1}>
                {formatAmount(m.totalMinor)}
              </Text>
            </Pressable>
          );
        })}
      </Card>

      <OptionSheet<HistoryRange>
        visible={rangeOpen}
        title={t('history.period')}
        options={[
          { value: 'year', label: t('history.thisYear', { year }) },
          { value: 'all', label: t('common.allTime') },
        ]}
        value={range}
        onSelect={setRange}
        onClose={() => setRangeOpen(false)}
      />
      <OptionSheet
        visible={pickerOpen}
        title={t('common.category')}
        options={[
          { value: null, label: t('common.allCategories') },
          ...groups.map((g) => ({ value: g.id as string | null, label: g.name, color: g.color })),
        ]}
        value={groupId}
        onSelect={setGroupId}
        onClose={() => setPickerOpen(false)}
      />
    </>
  );
}

const styles = StyleSheet.create({
  filterRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: space.sm,
  },
  filter: {
    height: size.segment,
    maxWidth: '60%',
    paddingLeft: 14,
    paddingRight: space.md,
    borderRadius: radius.pill,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surface,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  filterText: { ...type.meta, fontFamily: type.rowTitle.fontFamily, color: colors.text },
  chartCard: { padding: space.xl, gap: space.xl },
  kpiBlock: { gap: space.xs },
  meta: { ...type.meta, color: colors.textSecondary },
  kpiRow: { flexDirection: 'row', alignItems: 'baseline', gap: 6 },
  kpi: { ...type.kpi, color: colors.text },
  kpiCurrency: { ...type.body, color: colors.textSecondary },
  chart: { gap: space.sm },
  letters: { flexDirection: 'row', gap: space.sm },
  letter: { ...type.axisSmall, flex: 1, textAlign: 'center', color: colors.textSecondary },
  ends: { flexDirection: 'row', justifyContent: 'space-between' },
  endLabel: { ...type.axisSmall, color: colors.textSecondary },
  monthRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.md,
    paddingVertical: 14,
    paddingHorizontal: space.rowX,
    backgroundColor: colors.surface,
  },
  divider: { borderTopWidth: 1, borderTopColor: colors.divider },
  pressed: { backgroundColor: colors.bg },
  monthText: { flex: 1, gap: 2 },
  monthName: { ...type.rowTitle, color: colors.text },
  soFar: { ...type.fieldLabel, fontFamily: type.meta.fontFamily, color: colors.textSecondary },
  change: { flexDirection: 'row', alignItems: 'center', gap: 2 },
  changeText: { ...type.smallNumber, color: colors.textSecondary },
  amount: {
    ...type.rowAmount,
    color: colors.text,
    minWidth: size.amountColumn,
    textAlign: 'right',
  },
});
