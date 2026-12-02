// F4 Dashboard · Month: donut by group, group list with % and a Sum row, daily spending bars.
import { router } from 'expo-router';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { BarChart } from '@/components/BarChart';
import { Card } from '@/components/Card';
import { Donut } from '@/components/Donut';
import { GroupDot } from '@/components/GroupDot';
import { MonthSwitcher } from '@/components/MonthSwitcher';
import {
  dailyTotals,
  getCurrency,
  groupTotals,
  periodTotal,
} from '@expense-tracker/core/db/repository';
import { dailySeries, percentShares } from '@expense-tracker/core/domain/aggregates';
import { useDbQuery } from '@expense-tracker/core/hooks/useDbQuery';
import { useSelectedPeriod } from '@expense-tracker/core/hooks/useSelectedPeriod';
import { useI18n } from '@expense-tracker/core/i18n';
import {
  formatPeriodLabel,
  formatShortDate,
  periodRange,
  shiftPeriod,
} from '@expense-tracker/core/lib/dates';
import { formatAmount, roundToWhole } from '@expense-tracker/core/lib/money';
import {
  colors,
  groupColors,
  opacity,
  size,
  space,
  type,
} from '@expense-tracker/core/theme/tokens';

export function MonthView() {
  const now = new Date();
  const { t, locale } = useI18n();
  const { key, isCurrent, monthStartDay, goTo } = useSelectedPeriod(now);
  const range = periodRange(key, monthStartDay);

  const data = useDbQuery((db) => ({
    currency: getCurrency(db),
    total: periodTotal(db, range),
    groups: groupTotals(db, range),
    // Recurring bills land on the 1st and would dwarf everyday spending.
    daily: dailyTotals(db, range, { withoutRecurring: true }),
  }));

  const shares = percentShares(data.groups.map((g) => g.totalMinor));
  const rows = data.groups.map((g, i) => ({
    ...g,
    name: g.name ?? t('common.uncategorized'),
    share: shares[i] ?? 0,
  }));
  const series = dailySeries(range, data.daily, now);
  const dailySum = series.reduce((sum, d) => sum + d.totalMinor, 0);
  const perDay = series.length > 0 ? roundToWhole(dailySum / series.length) : 0;
  const middle = series[Math.floor((series.length - 1) / 2)];
  const last = series[series.length - 1];

  return (
    <>
      <MonthSwitcher
        label={formatPeriodLabel(key, locale)}
        onPrevious={() => goTo(shiftPeriod(key, -1))}
        onNext={() => goTo(shiftPeriod(key, 1))}
        nextDisabled={isCurrent}
      />

      <Card style={styles.summary}>
        <View style={styles.donut}>
          <Donut
            segments={rows.map((g) => ({
              value: g.totalMinor,
              color: g.color ?? groupColors.uncategorized,
            }))}
            accessibilityLabel={t('overview.byCategoryLabel', {
              list: rows.map((g) => `${g.name} ${g.share}%`).join(', '),
            })}
          >
            <Text style={styles.donutTotal}>{formatAmount(data.total)}</Text>
            <Text style={styles.donutCaption}>
              {t('overview.currencySpent', { currency: data.currency })}
            </Text>
          </Donut>
        </View>

        <View>
          {rows.length === 0 ? (
            <Text style={styles.empty}>{t('overview.noExpensesThisMonth')}</Text>
          ) : (
            rows.map((g, i) => {
              const content = (
                <>
                  <GroupDot color={g.color} />
                  <Text style={styles.groupName} numberOfLines={2}>
                    {g.name}
                  </Text>
                  <Text style={styles.share}>{g.share}%</Text>
                  <Text style={styles.amount} numberOfLines={1}>
                    {formatAmount(g.totalMinor)}
                  </Text>
                </>
              );
              const rowStyle = [styles.groupRow, i > 0 && styles.divider];
              // Uncategorized has no group to filter Entries by.
              return g.groupId ? (
                <Pressable
                  key={g.groupId}
                  accessibilityRole="button"
                  accessibilityLabel={`${g.name}, ${g.share}%, ${formatAmount(g.totalMinor)} ${data.currency}`}
                  accessibilityHint={t('overview.showsEntries')}
                  onPress={() =>
                    router.navigate({ pathname: '/entries', params: { group: g.groupId } })
                  }
                  style={({ pressed }) => [...rowStyle, pressed && { opacity: opacity.pressed }]}
                >
                  {content}
                </Pressable>
              ) : (
                <View key="uncategorized" style={rowStyle}>
                  {content}
                </View>
              );
            })
          )}
          <View
            style={styles.sumRow}
            accessible
            accessibilityLabel={t('overview.sumLabel', {
              amount: `${formatAmount(data.total)} ${data.currency}`,
            })}
          >
            <Text style={styles.sumLabel}>{t('common.sum')}</Text>
            <Text style={styles.sumAmount}>{formatAmount(data.total)}</Text>
          </View>
        </View>
      </Card>

      <Card style={styles.daily}>
        <View style={styles.dailyHeader}>
          <View>
            <Text style={styles.cardTitle}>{t('overview.dailySpending')}</Text>
            <Text style={styles.meta}>{t('overview.withoutRecurring')}</Text>
          </View>
          <Text style={styles.meta}>
            {t('overview.avgPerDay', { amount: `${formatAmount(perDay)} ${data.currency}` })}
          </Text>
        </View>
        <BarChart
          bars={series.map((d) => ({ key: d.day, value: d.totalMinor, highlight: d.isToday }))}
          height={size.dailyChart}
          gap={space.xs}
          radius={3}
          accessibilityLabel={t('overview.dailyLabel', {
            amount: `${formatAmount(perDay)} ${data.currency}`,
          })}
        />
        {series.length > 0 ? (
          <View style={styles.axis}>
            <Text style={styles.axisLabel}>{formatShortDate(series[0]!.day, locale)}</Text>
            {series.length > 2 && middle ? (
              <Text style={styles.axisLabel}>{formatShortDate(middle.day, locale)}</Text>
            ) : null}
            {last && series.length > 1 ? (
              <Text style={styles.axisLabel}>
                {last.isToday ? t('common.today') : formatShortDate(last.day, locale)}
              </Text>
            ) : null}
          </View>
        ) : null}
      </Card>
    </>
  );
}

const styles = StyleSheet.create({
  summary: {
    paddingTop: space.xxl,
    paddingHorizontal: space.xl,
    paddingBottom: space.md,
    gap: space.lg,
  },
  donut: { alignSelf: 'center' },
  donutTotal: { ...type.donutCenter, color: colors.text },
  donutCaption: { ...type.meta, color: colors.textSecondary, marginTop: 2 },
  groupRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.md,
    paddingVertical: space.md,
  },
  divider: { borderTopWidth: 1, borderTopColor: colors.divider },
  groupName: { ...type.rowTitle, color: colors.text, flex: 1 },
  share: { ...type.smallNumber, color: colors.textSecondary },
  amount: {
    ...type.rowAmount,
    color: colors.text,
    minWidth: size.amountColumn,
    textAlign: 'right',
  },
  sumRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingTop: 14,
    paddingBottom: 6,
    borderTopWidth: 1.5,
    borderTopColor: colors.text,
  },
  sumLabel: { ...type.rowTitleStrong, color: colors.text, flex: 1 },
  sumAmount: { ...type.sumAmount, color: colors.text },
  empty: { ...type.meta, color: colors.textSecondary, paddingVertical: space.md },
  daily: { padding: space.xl, gap: space.lg },
  dailyHeader: { flexDirection: 'row', alignItems: 'flex-start', justifyContent: 'space-between' },
  cardTitle: { ...type.rowTitleStrong, color: colors.text },
  meta: { ...type.meta, color: colors.textSecondary },
  axis: { flexDirection: 'row', justifyContent: 'space-between' },
  axisLabel: { ...type.axis, color: colors.textSecondary },
});
