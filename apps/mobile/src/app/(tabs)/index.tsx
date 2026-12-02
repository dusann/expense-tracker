// F2 Home: the selected month's total, comparisons, budget, recent entries (Add expense is the + in the tab bar).
import { router } from 'expo-router';
import { ArrowDownRight, ArrowUpRight, Heart, User } from 'lucide-react-native';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { runBackup } from '@/backup/actions';
import { BackupReminderCard } from '@/components/BackupReminderCard';
import { BudgetBar } from '@/components/BudgetBar';
import { CircleIconButton } from '@/components/Button';
import { Card } from '@/components/Card';
import { ExpenseRow } from '@/components/ExpenseRow';
import { MonthSwitcher } from '@/components/MonthSwitcher';
import { RecurringHint } from '@/components/RecurringHint';
import { Screen } from '@/components/Screen';
import { Tooltip } from '@/components/Tooltip';
import { TripBanner } from '@/components/TripBanner';
import { backupIsDue } from '@expense-tracker/core/db/backup';
import { getBudget } from '@expense-tracker/core/db/budgets';
import { firstExpenseDay } from '@expense-tracker/core/db/export';
import { generatedSummary } from '@expense-tracker/core/db/recurring';
import { getActiveTrip, tripSummary } from '@expense-tracker/core/db/trips';
import {
  getCurrency,
  getSetting,
  listExpenses,
  periodTotal,
} from '@expense-tracker/core/db/repository';
import {
  comparisonRanges,
  lastPeriods,
  monthlyAverage,
  percentChange,
} from '@expense-tracker/core/domain/aggregates';
import { useDbQuery } from '@expense-tracker/core/hooks/useDbQuery';
import { useSelectedPeriod } from '@expense-tracker/core/hooks/useSelectedPeriod';
import { useI18n } from '@expense-tracker/core/i18n';
import {
  formatMonthName,
  formatPeriodLabel,
  parseLocalIso,
  periodRange,
  shiftPeriod,
} from '@expense-tracker/core/lib/dates';
import { formatAmount, roundToWhole } from '@expense-tracker/core/lib/money';
import { useUiStore } from '@expense-tracker/core/store/ui';
import { colors, opacity, radius, size, space, type } from '@expense-tracker/core/theme/tokens';

const RECENT_COUNT = 4;
const AVERAGE_MONTHS = 12;

export default function HomeScreen() {
  const now = new Date();
  const { t, locale } = useI18n();
  const { key, isCurrent, monthStartDay, goTo } = useSelectedPeriod(now);
  const setDashboardView = useUiStore((s) => s.setDashboardView);
  const showToast = useUiStore((s) => s.showToast);

  const data = useDbQuery((db) => {
    const range = periodRange(key, monthStartDay);
    const compare = comparisonRanges(key, monthStartDay, now);
    return {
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
  // The whole story, in the pill's tooltip (and for screen readers).
  const averageTip =
    vsAverage === null || data.average === null
      ? null
      : t('overview.averageTip', {
          average: `${formatAmount(roundToWhole(data.average))} ${data.currency}`,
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
              total: `${formatAmount(data.total)} ${data.currency}`,
              percent: Math.abs(vsAverage),
            },
          ),
        });

  return (
    <Screen compactTop>
      {/* Account and Support are placeholders for later: for now they only say so. */}
      <View style={styles.top}>
        <View style={styles.icons}>
          <CircleIconButton
            icon={Heart}
            accessibilityLabel={t('overview.support')}
            onPress={() => showToast({ message: t('overview.supportLater') })}
            color={colors.support}
            backgroundColor={colors.surface}
            bordered
          />
          <CircleIconButton
            icon={User}
            accessibilityLabel={t('overview.account')}
            onPress={() => showToast({ message: t('overview.accountLater') })}
            color={colors.primaryText}
            backgroundColor={colors.selectedTint}
          />
        </View>
        <MonthSwitcher
          label={formatPeriodLabel(key, locale)}
          onPrevious={() => goTo(shiftPeriod(key, -1))}
          onNext={() => goTo(shiftPeriod(key, 1))}
          nextDisabled={isCurrent}
        />
      </View>

      {/* The card opens the Dashboard; the average pill is its own button (tooltip), so it sits
          beside that area rather than inside it (no nested buttons on web). */}
      <View style={styles.totalCard}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={[
            `${totalLabel}: ${formatAmount(data.total)} ${data.currency}`,
            previousText,
          ]
            .filter(Boolean)
            .join(', ')}
          accessibilityHint={t('overview.opensDashboard')}
          onPress={() => {
            setDashboardView('month');
            router.navigate('/dashboard');
          }}
          style={({ pressed }) => [styles.totalMain, pressed && { opacity: opacity.pressed }]}
        >
          <Text style={styles.label}>{totalLabel}</Text>
          <View style={styles.totalRow}>
            <Text style={styles.hero} numberOfLines={1} adjustsFontSizeToFit>
              {formatAmount(data.total)}
            </Text>
            <Text style={styles.currency}>{data.currency}</Text>
          </View>
          {previousText !== null ? <ChangePill change={data.change!} text={previousText} /> : null}
        </Pressable>
        {averageText !== null && averageTip !== null ? (
          <Tooltip text={averageTip}>
            <ChangePill change={vsAverage!} text={averageText} />
          </Tooltip>
        ) : null}
        <BudgetBar
          totalMinor={data.total}
          budgetMinor={data.budget}
          currency={data.currency}
          onPress={() => router.push({ pathname: '/budget', params: { month: key } })}
        />
      </View>

      {isCurrent && data.recurring.needsAmount.length > 0 ? (
        <RecurringHint missing={data.recurring.needsAmount.length} />
      ) : null}

      {data.trip ? (
        <TripBanner
          id={data.trip.trip.id}
          name={data.trip.trip.name}
          totalMinor={data.trip.totalMinor}
          days={data.trip.days}
          currency={data.currency}
        />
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
              (fileName) => showToast({ message: t('overview.backedUp', { file: fileName }) }),
              (error: unknown) =>
                showToast({ message: t('overview.backupFailed', { error: String(error) }) }),
            )
          }
        />
      ) : null}

      <Card>
        <View style={styles.cardHeader}>
          <Text style={styles.cardTitle}>{t('overview.recent')}</Text>
          <Pressable
            accessibilityRole="link"
            onPress={() => router.navigate('/entries')}
            hitSlop={space.md}
          >
            <Text style={styles.link}>{t('overview.seeAll')}</Text>
          </Pressable>
        </View>
        {data.recent.length === 0 ? (
          <Text style={styles.empty}>
            {isCurrent
              ? t('overview.emptyThisMonth')
              : t('overview.emptyMonth', { month: monthName })}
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

/** "↘ 12% less than November so far" — a white pill in the total card. */
function ChangePill({ change, text }: { change: number; text: string }) {
  const Arrow = change < 0 ? ArrowDownRight : ArrowUpRight;
  return (
    <View style={styles.pill}>
      {change !== 0 ? (
        <Arrow size={size.iconSmall} color={colors.primaryText} strokeWidth={2} />
      ) : null}
      <Text style={styles.pillText}>{text}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  top: { gap: space.sm },
  icons: { flexDirection: 'row', justifyContent: 'flex-end', gap: space.sm },
  // Soft mint card, everything centred (chosen by the user over the mockup's bare total).
  totalCard: {
    minHeight: size.totalCard,
    alignItems: 'center',
    justifyContent: 'center',
    gap: space.md,
    backgroundColor: colors.selectedTint,
    borderRadius: radius.sheet,
    // Above the blocks below, so the average tooltip can overlap them.
    zIndex: 1,
    padding: space.xl,
  },
  label: { ...type.label, color: colors.primaryText },
  totalRow: { flexDirection: 'row', alignItems: 'baseline', gap: space.sm },
  hero: { ...type.hero, color: colors.text, flexShrink: 1 },
  currency: { ...type.currency, color: colors.textSecondary },
  totalMain: { alignItems: 'center', gap: space.md },
  pill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.xs,
    backgroundColor: colors.surface,
    borderRadius: radius.pill,
    paddingVertical: 6,
    paddingHorizontal: space.md,
  },
  pillText: { ...type.body, color: colors.primaryText, flexShrink: 1 },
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
