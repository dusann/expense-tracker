import { type AccessibilityActionEvent, Pressable, StyleSheet, Text, View } from 'react-native';

import type { ExpenseRow as Row } from '@expense-tracker/core/db/repository';
import { formatTime, formatWhen } from '@expense-tracker/core/lib/dates';
import { formatAmount } from '@expense-tracker/core/lib/money';
import { colors, space, type } from '@expense-tracker/core/theme/tokens';

import { GroupDot } from './GroupDot';

type Props = {
  expense: Row;
  now: Date;
  divider?: boolean;
  /** Under a day header the day is implied: show only the time. */
  timeOnly?: boolean;
  onPress: () => void;
  /** e.g. a "Delete" action for screen readers on swipeable rows. */
  accessibilityActions?: { name: string; label: string }[];
  onAccessibilityAction?: (event: AccessibilityActionEvent) => void;
};

/** Colour dot · category name + "note · when" · amount. The whole row is pressable. */
export function ExpenseRow({
  expense,
  now,
  divider,
  timeOnly,
  onPress,
  accessibilityActions,
  onAccessibilityAction,
}: Props) {
  const title = expense.categoryName ?? 'Uncategorized';
  const when = timeOnly ? formatTime(expense.spentAt) : formatWhen(expense.spentAt, now);
  const meta = [expense.note, expense.tripName, when].filter(Boolean).join(' · ');
  const needsAmount = expense.status === 'needs_amount';
  const amount = needsAmount ? 'Add amount' : formatAmount(expense.amountMinor);

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`${title}, ${needsAmount ? 'needs an amount' : `${amount} ${expense.currency}`}, ${meta}`}
      accessibilityHint="Opens the expense for editing"
      accessibilityActions={accessibilityActions}
      onAccessibilityAction={onAccessibilityAction}
      onPress={onPress}
      style={({ pressed }) => [styles.row, divider && styles.divider, pressed && styles.pressed]}
    >
      <GroupDot color={expense.color} />
      <View style={styles.text}>
        <Text style={styles.title} numberOfLines={1}>
          {title}
        </Text>
        <Text style={styles.meta} numberOfLines={1}>
          {meta}
        </Text>
      </View>
      <Text style={needsAmount ? styles.missing : styles.amount}>{amount}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
    paddingVertical: space.rowY,
    paddingHorizontal: space.rowX,
    backgroundColor: colors.surface,
  },
  divider: { borderTopWidth: 1, borderTopColor: colors.divider },
  pressed: { backgroundColor: colors.bg },
  text: { flex: 1, gap: 2 },
  title: { ...type.rowTitle, color: colors.text },
  meta: { ...type.meta, color: colors.textSecondary },
  amount: { ...type.rowAmount, color: colors.text },
  missing: { ...type.meta, color: colors.primaryText },
});
