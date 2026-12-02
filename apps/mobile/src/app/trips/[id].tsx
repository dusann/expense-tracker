// F9 Trip: total, days, per day, breakdown by group and the trip's entries.
import { router, useLocalSearchParams } from 'expo-router';
import { Pencil, Trash } from 'lucide-react-native';
import { StyleSheet, Text, View } from 'react-native';

import { BackLink } from '@/components/BackLink';
import { IconButton, SecondaryButton } from '@/components/Button';
import { Card } from '@/components/Card';
import { ExpenseRow } from '@/components/ExpenseRow';
import { GroupDot } from '@/components/GroupDot';
import { Screen } from '@/components/Screen';
import { getDb } from '@expense-tracker/core/db/client';
import { dailyTotals, getCurrency, listExpenses } from '@expense-tracker/core/db/repository';
import {
  deleteTrip,
  endTrip,
  restoreTrip,
  resumeTrip,
  tripSummary,
} from '@expense-tracker/core/db/trips';
import { percentShares } from '@expense-tracker/core/domain/aggregates';
import { groupByDay } from '@expense-tracker/core/domain/entries';
import { useDbQuery } from '@expense-tracker/core/hooks/useDbQuery';
import { useI18n } from '@expense-tracker/core/i18n';
import { ALL_TIME, formatDayHeader, formatSpan, toLocalIso } from '@expense-tracker/core/lib/dates';
import { formatAmount, roundToWhole } from '@expense-tracker/core/lib/money';
import { useUiStore } from '@expense-tracker/core/store/ui';
import { colors, size, space, type } from '@expense-tracker/core/theme/tokens';

export default function TripScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { t, locale } = useI18n();
  const showToast = useUiStore((s) => s.showToast);
  const now = new Date();
  const data = useDbQuery((db) => ({
    summary: tripSummary(db, id, now),
    currency: getCurrency(db),
    rows: listExpenses(db, ALL_TIME, { tripId: id }),
    totals: dailyTotals(db, ALL_TIME, { tripId: id }),
  }));
  const { summary, currency } = data;

  if (!summary) {
    return (
      <Screen
        pushed
        header={<BackLink label={t('trips.title')} fallback="/trips" />}
        title={t('trips.notFound')}
      />
    );
  }

  const { trip } = summary;
  const active = trip.endedAt === null;
  const shares = percentShares(summary.byGroup.map((g) => g.totalMinor));
  const sections = groupByDay(data.rows, data.totals);

  const remove = () => {
    const deleted = deleteTrip(getDb(), trip.id);
    router.back();
    showToast({
      message: t('trips.deleted', { name: trip.name }),
      actionLabel: t('common.undo'),
      onAction: () => restoreTrip(getDb(), deleted),
    });
  };

  return (
    <Screen
      pushed
      header={
        <View style={styles.headerRow}>
          <BackLink label={t('trips.title')} fallback="/trips" />
          <View style={styles.headerActions}>
            <IconButton
              icon={Pencil}
              accessibilityLabel={t('trips.rename')}
              onPress={() => router.push({ pathname: '/trips/edit', params: { id: trip.id } })}
              color={colors.textSecondary}
            />
            <IconButton
              icon={Trash}
              accessibilityLabel={t('trips.delete')}
              onPress={remove}
              color={colors.textSecondary}
            />
          </View>
        </View>
      }
      title={trip.name}
    >
      <Card style={styles.summary}>
        <Text style={styles.meta}>
          {t(active ? 'trips.summaryMetaActive' : 'trips.summaryMeta', {
            span: formatSpan(trip.startedAt, trip.endedAt ?? toLocalIso(now), locale),
            days: t('common.days', { count: summary.days }),
          })}
        </Text>
        <View style={styles.kpiRow}>
          <Text style={styles.kpi}>{formatAmount(summary.totalMinor)}</Text>
          <Text style={styles.kpiUnit}>{currency}</Text>
        </View>
        <Text style={styles.meta}>
          {t('trips.perDayNote', {
            amount: formatAmount(roundToWhole(summary.perDayMinor)),
            currency,
          })}
        </Text>
      </Card>

      {summary.byGroup.length > 0 ? (
        <Card style={styles.groups}>
          {summary.byGroup.map((g, i) => (
            <View
              key={g.groupId ?? 'none'}
              style={[styles.groupRow, i > 0 && styles.divider]}
              accessible
              accessibilityLabel={`${g.name ?? t('common.uncategorized')}, ${shares[i]}%, ${formatAmount(g.totalMinor)} ${currency}`}
            >
              <GroupDot color={g.color} />
              <Text style={styles.groupName} numberOfLines={1}>
                {g.name ?? t('common.uncategorized')}
              </Text>
              <Text style={styles.share}>{shares[i]}%</Text>
              <Text style={styles.amount} numberOfLines={1}>
                {formatAmount(g.totalMinor)}
              </Text>
            </View>
          ))}
        </Card>
      ) : (
        <Text style={styles.meta}>{t('trips.noExpenses')}</Text>
      )}

      {active ? (
        <SecondaryButton
          label={t('trips.end')}
          onPress={() => {
            endTrip(getDb(), trip.id);
            showToast({
              message: t('trips.ended', { name: trip.name }),
              actionLabel: t('common.undo'),
              onAction: () => resumeTrip(getDb(), trip.id),
            });
          }}
        />
      ) : (
        <SecondaryButton label={t('trips.continue')} onPress={() => resumeTrip(getDb(), trip.id)} />
      )}

      {sections.map((section) => (
        <View key={section.day} style={styles.day}>
          <View
            style={styles.dayHeader}
            accessible
            accessibilityRole="header"
            accessibilityLabel={`${formatDayHeader(section.day, now, locale)}, ${formatAmount(section.totalMinor)} ${currency}`}
          >
            <Text style={styles.dayLabel}>{formatDayHeader(section.day, now, locale)}</Text>
            <Text style={styles.dayTotal}>
              {formatAmount(section.totalMinor)} {currency}
            </Text>
          </View>
          <Card>
            {section.data.map((expense, i) => (
              <View key={expense.id}>
                <ExpenseRow
                  expense={{ ...expense, tripName: null }}
                  now={now}
                  timeOnly
                  divider={i > 0}
                  onPress={() => router.push({ pathname: '/add', params: { id: expense.id } })}
                />
              </View>
            ))}
          </Card>
        </View>
      ))}
    </Screen>
  );
}

const styles = StyleSheet.create({
  headerRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  headerActions: { flexDirection: 'row', marginRight: -space.md },
  summary: { paddingVertical: 18, paddingHorizontal: space.xl, gap: 6 },
  meta: { ...type.meta, color: colors.textSecondary },
  kpiRow: { flexDirection: 'row', alignItems: 'baseline', gap: 6 },
  kpi: { ...type.kpi, color: colors.text },
  kpiUnit: { ...type.body, color: colors.textSecondary },
  groups: { paddingHorizontal: space.xl },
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
  day: { gap: space.sm },
  dayHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'baseline' },
  dayLabel: { ...type.label, color: colors.textSecondary },
  dayTotal: { ...type.labelAmount, color: colors.textSecondary },
});
