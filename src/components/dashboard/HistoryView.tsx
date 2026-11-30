// F7 Dashboard · History: last 12 months as bars with the monthly average, month list with change.
import { ArrowDownRight, ArrowUpRight, Check, ChevronDown } from 'lucide-react-native';
import { useState } from 'react';
import { Modal, Pressable, StyleSheet, Text, View } from 'react-native';

import { BarChart } from '@/components/BarChart';
import { Card } from '@/components/Card';
import { GroupDot } from '@/components/GroupDot';
import { Sheet } from '@/components/Sheet';
import { getCurrency, listGroups, periodTotal } from '@/db/repository';
import { lastPeriods, monthlyAverage, percentChange } from '@/domain/aggregates';
import { useDbQuery } from '@/hooks/useDbQuery';
import { useSelectedPeriod } from '@/hooks/useSelectedPeriod';
import { formatMonthLetter, formatPeriodLabel, periodRange } from '@/lib/dates';
import { formatAmount, roundToWhole } from '@/lib/money';
import { useUiStore } from '@/store/ui';
import { colors, opacity, radius, size, space, type } from '@/theme/tokens';

const MONTHS = 12;

export function HistoryView() {
  const now = new Date();
  const { currentKey, monthStartDay, goTo } = useSelectedPeriod(now);
  const groupId = useUiStore((s) => s.historyGroupId);
  const setGroupId = useUiStore((s) => s.setHistoryGroupId);
  const setView = useUiStore((s) => s.setDashboardView);
  const [pickerOpen, setPickerOpen] = useState(false);

  const groups = useDbQuery(listGroups);
  const data = useDbQuery((db) => ({
    currency: getCurrency(db),
    // One extra month so the oldest row can show its change too.
    months: lastPeriods(currentKey, MONTHS + 1).map((key) => ({
      key,
      totalMinor: periodTotal(db, periodRange(key, monthStartDay), groupId ?? undefined),
    })),
  }));

  const months = data.months.slice(1);
  const average = monthlyAverage(months, currentKey);
  const rows = months
    .map((m, i) => ({ ...m, change: percentChange(m.totalMinor, data.months[i]!.totalMinor) }))
    .reverse();
  const filterLabel = groups.find((g) => g.id === groupId)?.name ?? 'All categories';

  const openMonth = (key: string) => {
    goTo(key);
    setView('month');
  };

  return (
    <>
      <View style={styles.filterRow}>
        <Text style={styles.sectionLabel}>Last 12 months</Text>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={`Category: ${filterLabel}`}
          accessibilityHint="Changes the category"
          onPress={() => setPickerOpen(true)}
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
          <Text style={styles.meta}>Monthly average</Text>
          <View style={styles.kpiRow}>
            <Text style={styles.kpi}>
              {average === null ? '–' : formatAmount(roundToWhole(average))}
            </Text>
            <Text style={styles.kpiCurrency}>{data.currency}</Text>
          </View>
        </View>
        <View style={styles.chart}>
          <BarChart
            bars={months.map((m) => ({
              key: m.key,
              value: m.totalMinor,
              highlight: m.key === currentKey,
            }))}
            height={size.monthlyChart}
            gap={space.sm}
            radius={radius.input}
            average={average}
            accessibilityLabel={`Last 12 months${
              average === null
                ? ''
                : `, average ${formatAmount(roundToWhole(average))} ${data.currency}`
            }`}
          />
          <View style={styles.letters}>
            {months.map((m) => (
              <Text key={m.key} style={styles.letter}>
                {formatMonthLetter(m.key)}
              </Text>
            ))}
          </View>
        </View>
      </Card>

      <Card>
        {rows.map((m, i) => {
          const soFar = m.key === currentKey;
          const Arrow = m.change !== null && m.change < 0 ? ArrowDownRight : ArrowUpRight;
          return (
            <Pressable
              key={m.key}
              accessibilityRole="button"
              accessibilityLabel={`${formatPeriodLabel(m.key)}${soFar ? ', so far' : ''}, ${formatAmount(
                m.totalMinor,
              )} ${data.currency}${
                m.change !== null && m.change !== 0
                  ? `, ${Math.abs(m.change)}% ${m.change < 0 ? 'less' : 'more'} than the month before`
                  : ''
              }`}
              accessibilityHint="Opens this month"
              onPress={() => openMonth(m.key)}
              style={({ pressed }) => [
                styles.monthRow,
                i > 0 && styles.divider,
                pressed && styles.pressed,
              ]}
            >
              <View style={styles.monthText}>
                <Text style={styles.monthName}>{formatPeriodLabel(m.key)}</Text>
                {soFar ? <Text style={styles.soFar}>So far</Text> : null}
              </View>
              {m.change !== null ? (
                <View style={styles.change}>
                  {m.change !== 0 ? (
                    <Arrow size={14} color={colors.textSecondary} strokeWidth={1.5} />
                  ) : null}
                  <Text style={styles.changeText}>{Math.abs(m.change)}%</Text>
                </View>
              ) : null}
              <Text style={styles.amount}>{formatAmount(m.totalMinor)}</Text>
            </Pressable>
          );
        })}
      </Card>

      <Modal
        visible={pickerOpen}
        transparent
        animationType="none"
        onRequestClose={() => setPickerOpen(false)}
      >
        <Sheet title="Category" onClose={() => setPickerOpen(false)}>
          <View>
            {[{ id: null, name: 'All categories', color: undefined }, ...groups].map((g) => {
              const selected = g.id === groupId;
              return (
                <Pressable
                  key={g.id ?? 'all'}
                  accessibilityRole="button"
                  accessibilityState={{ selected }}
                  onPress={() => {
                    setGroupId(g.id);
                    setPickerOpen(false);
                  }}
                  style={({ pressed }) => [styles.option, pressed && styles.pressed]}
                >
                  {g.color !== undefined ? <GroupDot color={g.color} /> : null}
                  <Text style={styles.optionText}>{g.name}</Text>
                  {selected ? (
                    <Check size={size.icon} color={colors.primaryText} strokeWidth={1.5} />
                  ) : null}
                </Pressable>
              );
            })}
          </View>
        </Sheet>
      </Modal>
    </>
  );
}

const styles = StyleSheet.create({
  filterRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  sectionLabel: { ...type.label, color: colors.textSecondary },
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
  amount: { ...type.rowAmount, color: colors.text, width: size.amountColumn, textAlign: 'right' },
  option: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.md,
    minHeight: size.buttonPrimary,
  },
  optionText: { ...type.rowTitle, color: colors.text, flex: 1 },
});
