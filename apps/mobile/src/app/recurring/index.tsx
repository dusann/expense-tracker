// F8 Recurring expenses (08-recurring-expenses.png): the template grouped by category.
import { router } from 'expo-router';
import { Plus } from 'lucide-react-native';
import { Fragment } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { BackLink } from '@/components/BackLink';
import { SecondaryButton } from '@/components/Button';
import { Card } from '@/components/Card';
import { IconTile } from '@/components/CategoryIcon';
import { GroupDot } from '@/components/GroupDot';
import { Screen } from '@/components/Screen';
import { Tag } from '@/components/Tag';
import {
  type RecurringCategory,
  type RecurringItemRow,
  recurringOverview,
} from '@expense-tracker/core/db/recurring';
import { getCurrency, getMonthStartDay } from '@expense-tracker/core/db/repository';
import { useDbQuery } from '@expense-tracker/core/hooks/useDbQuery';
import { ordinal } from '@expense-tracker/core/lib/dates';
import { formatAmount } from '@expense-tracker/core/lib/money';
import { colors, size, space, type } from '@expense-tracker/core/theme/tokens';

const edit = (id?: string) =>
  router.push(id ? { pathname: '/recurring/edit', params: { id } } : '/recurring/edit');

/** Amount, or a Varies / Paused tag, for one item. */
function ItemValue({ item, large }: { item: RecurringItemRow; large?: boolean }) {
  if (!item.active) return <Tag variant="paused" />;
  if (item.defaultAmountMinor === null) return <Tag variant="varies" />;
  return (
    <Text style={large ? styles.amount : styles.itemAmount}>
      {formatAmount(item.defaultAmountMinor)}
    </Text>
  );
}

const describe = (item: RecurringItemRow, currency: string) =>
  `${item.name}, ${
    !item.active
      ? 'paused'
      : item.defaultAmountMinor === null
        ? 'amount varies'
        : `${formatAmount(item.defaultAmountMinor)} ${currency}`
  }`;

function CategoryBlock({
  category,
  first,
  currency,
}: {
  category: RecurringCategory;
  first: boolean;
  currency: string;
}) {
  const [only] = category.items;
  // Single-item categories show only the category row (F8), with the item's name if it differs.
  if (category.items.length === 1 && only) {
    return (
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={describe(only, currency)}
        accessibilityHint="Edits this recurring expense"
        onPress={() => edit(only.id)}
        style={({ pressed }) => [
          styles.header,
          styles.single,
          !first && styles.divider,
          pressed && styles.pressed,
        ]}
      >
        <IconTile icon={category.icon} />
        <View style={styles.headerText}>
          <Text style={styles.categoryName}>{category.name}</Text>
          {only.name !== category.name ? <Text style={styles.meta}>{only.name}</Text> : null}
        </View>
        <ItemValue item={only} large />
      </Pressable>
    );
  }

  const activeItems = category.items.filter((i) => i.active);
  return (
    <View style={!first && styles.divider}>
      <View style={styles.header} accessibilityRole="header">
        <IconTile icon={category.icon} />
        <Text style={[styles.categoryName, styles.headerText]}>{category.name}</Text>
        {category.subtotalMinor > 0 ? (
          <Text style={styles.amount}>{formatAmount(category.subtotalMinor)}</Text>
        ) : activeItems.length === 0 ? (
          <Tag variant="paused" />
        ) : (
          <Tag variant="varies" />
        )}
      </View>
      {category.items.map((item, i) => (
        <Pressable
          key={item.id}
          accessibilityRole="button"
          accessibilityLabel={describe(item, currency)}
          accessibilityHint="Edits this recurring expense"
          onPress={() => edit(item.id)}
          style={({ pressed }) => [
            styles.item,
            i === category.items.length - 1 && styles.itemLast,
            pressed && styles.pressed,
          ]}
        >
          <Text style={styles.itemName}>{item.name}</Text>
          <ItemValue item={item} />
        </Pressable>
      ))}
    </View>
  );
}

export default function RecurringScreen() {
  const data = useDbQuery((db) => ({
    overview: recurringOverview(db),
    currency: getCurrency(db),
    monthStartDay: getMonthStartDay(db),
  }));
  const { overview, currency, monthStartDay } = data;
  const group = overview.groups.length === 1 ? overview.groups[0] : undefined;
  const counts = `${overview.activeCount} active${
    overview.pausedCount ? `, ${overview.pausedCount} paused` : ''
  }`;

  return (
    <Screen
      pushed
      header={<BackLink label="Settings" fallback="/settings" />}
      title="Recurring expenses"
    >
      <Card style={styles.summary}>
        <Text style={styles.meta13}>
          Added automatically on the {ordinal(monthStartDay)} of every month
        </Text>
        <View style={styles.kpiRow}>
          <Text style={styles.kpi}>{formatAmount(overview.monthlyTotalMinor)}</Text>
          <Text style={styles.kpiUnit}>{currency} / month</Text>
        </View>
        {overview.activeCount + overview.pausedCount > 0 ? (
          <View style={styles.countedRow}>
            {group ? <GroupDot color={group.color} size={size.chipDot} /> : null}
            <Text style={styles.meta13}>
              {group
                ? `Counted under ${group.name} · ${counts}`
                : `Across ${overview.groups.length} categories · ${counts}`}
            </Text>
          </View>
        ) : null}
      </Card>

      {overview.categories.length > 0 ? (
        <Card>
          {overview.categories.map((category, i) => (
            <Fragment key={category.categoryId}>
              <CategoryBlock category={category} first={i === 0} currency={currency} />
            </Fragment>
          ))}
        </Card>
      ) : (
        <Text style={styles.meta13}>
          Nothing here yet. Add bills you pay every month and they’ll be filled in for you.
        </Text>
      )}

      <SecondaryButton label="Add recurring expense" icon={Plus} onPress={() => edit()} />
    </Screen>
  );
}

const styles = StyleSheet.create({
  summary: { paddingVertical: 18, paddingHorizontal: space.xl, gap: 6 },
  meta13: { ...type.meta, color: colors.textSecondary, flexShrink: 1 },
  kpiRow: { flexDirection: 'row', alignItems: 'baseline', gap: 6 },
  kpi: { ...type.kpi, color: colors.text },
  kpiUnit: { ...type.body, color: colors.textSecondary },
  countedRow: { flexDirection: 'row', alignItems: 'center', gap: space.sm },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.md,
    paddingTop: 14,
    paddingBottom: 6,
    paddingHorizontal: space.rowX,
    backgroundColor: colors.surface,
  },
  single: { paddingBottom: 14 },
  headerText: { flex: 1, gap: 1 },
  divider: { borderTopWidth: 1, borderTopColor: colors.divider },
  pressed: { backgroundColor: colors.bg },
  categoryName: { ...type.rowTitleStrong, color: colors.text },
  meta: { ...type.small, color: colors.textSecondary },
  amount: { ...type.rowAmount, color: colors.text },
  item: {
    flexDirection: 'row',
    alignItems: 'center',
    minHeight: size.touch,
    paddingVertical: 10,
    paddingRight: space.rowX,
    paddingLeft: 64,
    backgroundColor: colors.surface,
  },
  itemLast: { paddingBottom: 14 },
  itemName: { ...type.listItem, color: colors.text, flex: 1 },
  itemAmount: { ...type.smallAmount, color: colors.textSecondary },
});
