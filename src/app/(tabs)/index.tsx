// F2 Home: the selected month's total, comparison with last month, recent entries, Add expense.
import { router } from 'expo-router';
import { ArrowDownRight, ArrowUpRight, Plus } from 'lucide-react-native';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { runBackup } from '@/backup/actions';
import { BackupReminderCard } from '@/components/BackupReminderCard';
import { PrimaryButton } from '@/components/Button';
import { Card } from '@/components/Card';
import { ExpenseRow } from '@/components/ExpenseRow';
import { MonthSwitcher } from '@/components/MonthSwitcher';
import { RecurringCard, shouldShowRecurringCard } from '@/components/RecurringCard';
import { Screen } from '@/components/Screen';
import { TripBanner } from '@/components/TripBanner';
import { backupIsDue } from '@/db/backup';
import { firstExpenseDay } from '@/db/export';
import { generatedSummary } from '@/db/recurring';
import { getActiveTrip, tripSummary } from '@/db/trips';
import { getCurrency, getSetting, listExpenses, periodTotal } from '@/db/repository';
import { comparisonRanges, percentChange } from '@/domain/aggregates';
import { useDbQuery } from '@/hooks/useDbQuery';
import { useSelectedPeriod } from '@/hooks/useSelectedPeriod';
import {
  formatMonthName,
  formatPeriodLabel,
  parseLocalIso,
  periodRange,
  shiftPeriod,
} from '@/lib/dates';
import { formatAmount } from '@/lib/money';
import { useUiStore } from '@/store/ui';
import { colors, opacity, space, type } from '@/theme/tokens';

const RECENT_COUNT = 4;

export default function HomeScreen() {
  const now = new Date();
  const { key, isCurrent, monthStartDay, goTo } = useSelectedPeriod(now);
  const setDashboardView = useUiStore((s) => s.setDashboardView);
  const showToast = useUiStore((s) => s.showToast);

  const data = useDbQuery((db) => {
    const range = periodRange(key, monthStartDay);
    const compare = comparisonRanges(key, monthStartDay, now);
    return {
      currency: getCurrency(db),
      total: periodTotal(db, range),
      change: periodTotal(db, periodRange(compare.previousKey, monthStartDay))
        ? percentChange(periodTotal(db, compare.current), periodTotal(db, compare.previous))
        : null, // hidden when the previous month has no data
      compare,
      recent: listExpenses(db, range, { limit: RECENT_COUNT }),
      recurring: generatedSummary(db, key),
      lastBackupAt: getSetting(db, 'last_backup_at'),
      firstDay: firstExpenseDay(db),
      trip: (() => {
        const active = getActiveTrip(db);
        return active ? tripSummary(db, active.id, now) : undefined;
      })(),
      dayOfPeriod: Math.floor((now.getTime() - parseLocalIso(range.start).getTime()) / 86_400_000),
    };
  });

  const previousName = formatMonthName(data.compare.previousKey);
  const totalLabel = isCurrent ? 'Spent this month' : `Spent in ${formatMonthName(key)}`;

  return (
    <Screen
      footer={<PrimaryButton label="Add expense" icon={Plus} onPress={() => router.push('/add')} />}
    >
      <MonthSwitcher
        label={formatPeriodLabel(key)}
        onPrevious={() => goTo(shiftPeriod(key, -1))}
        onNext={() => goTo(shiftPeriod(key, 1))}
        nextDisabled={isCurrent}
      />

      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`${totalLabel}: ${formatAmount(data.total)} ${data.currency}`}
        accessibilityHint="Opens the dashboard"
        onPress={() => {
          setDashboardView('month');
          router.navigate('/dashboard');
        }}
        style={({ pressed }) => [styles.totalBlock, pressed && { opacity: opacity.pressed }]}
      >
        <Text style={styles.label}>{totalLabel}</Text>
        <View style={styles.totalRow}>
          <Text style={styles.hero} numberOfLines={1} adjustsFontSizeToFit>
            {formatAmount(data.total)}
          </Text>
          <Text style={styles.currency}>{data.currency}</Text>
        </View>
        {data.change !== null ? (
          <Comparison
            change={data.change}
            previousName={previousName}
            soFar={data.compare.partial}
          />
        ) : null}
      </Pressable>

      {data.trip ? (
        <TripBanner
          id={data.trip.trip.id}
          name={data.trip.trip.name}
          totalMinor={data.trip.totalMinor}
          days={data.trip.days}
          currency={data.currency}
        />
      ) : null}

      {isCurrent && shouldShowRecurringCard(data.recurring, data.dayOfPeriod) ? (
        <RecurringCard summary={data.recurring} currency={data.currency} />
      ) : null}

      {isCurrent && backupIsDue(data.lastBackupAt, data.firstDay, now) ? (
        <BackupReminderCard
          daysSinceBackup={
            data.lastBackupAt
              ? Math.floor(
                  (now.getTime() - parseLocalIso(data.lastBackupAt).getTime()) / 86_400_000,
                )
              : null
          }
          onPress={() =>
            runBackup().then(
              (fileName) => showToast({ message: `Backed up to ${fileName}` }),
              (error: unknown) => showToast({ message: `Backup failed: ${String(error)}` }),
            )
          }
        />
      ) : null}

      <Card>
        <View style={styles.cardHeader}>
          <Text style={styles.cardTitle}>Recent</Text>
          <Pressable
            accessibilityRole="link"
            onPress={() => router.navigate('/entries')}
            hitSlop={space.md}
          >
            <Text style={styles.link}>See all</Text>
          </Pressable>
        </View>
        {data.recent.length === 0 ? (
          <Text style={styles.empty}>
            {isCurrent
              ? 'No expenses yet. Tap Add expense to log one.'
              : `No expenses in ${formatMonthName(key)}.`}
          </Text>
        ) : (
          data.recent.map((expense, index) => (
            <ExpenseRow
              key={expense.id}
              expense={expense}
              now={now}
              divider={index > 0}
              onPress={() => router.push({ pathname: '/add', params: { id: expense.id } })}
            />
          ))
        )}
      </Card>
    </Screen>
  );
}

function Comparison({
  change,
  previousName,
  soFar,
}: {
  change: number;
  previousName: string;
  soFar: boolean;
}) {
  const suffix = soFar ? ' so far' : '';
  if (change === 0) {
    return <Text style={styles.comparison}>{`Same as ${previousName}${suffix}`}</Text>;
  }
  const Arrow = change < 0 ? ArrowDownRight : ArrowUpRight;
  return (
    <View style={styles.comparisonRow}>
      <View style={styles.change}>
        <Arrow size={18} color={colors.primaryText} strokeWidth={1.75} />
        <Text style={styles.changeText}>
          {Math.abs(change)}% {change < 0 ? 'less' : 'more'}
        </Text>
      </View>
      <Text style={styles.comparison}>{`than ${previousName}${suffix}`}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  totalBlock: { gap: space.sm },
  label: { ...type.label, color: colors.textSecondary },
  totalRow: { flexDirection: 'row', alignItems: 'baseline', gap: space.sm },
  hero: { ...type.hero, color: colors.text, flexShrink: 1 },
  currency: { ...type.currency, color: colors.textSecondary },
  comparisonRow: { flexDirection: 'row', alignItems: 'center', gap: 6, flexWrap: 'wrap' },
  change: { flexDirection: 'row', alignItems: 'center', gap: space.xs },
  changeText: {
    ...type.body,
    fontFamily: type.rowTitleStrong.fontFamily,
    color: colors.primaryText,
  },
  comparison: { ...type.comparison, color: colors.textSecondary },
  cardHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingTop: space.lg,
    paddingBottom: space.sm,
    paddingHorizontal: space.rowX,
  },
  cardTitle: { ...type.rowTitleStrong, color: colors.text },
  link: { ...type.body, color: colors.primaryText },
  empty: {
    ...type.meta,
    color: colors.textSecondary,
    paddingHorizontal: space.rowX,
    paddingBottom: space.xl,
    paddingTop: space.xs,
  },
});
