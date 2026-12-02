// Home's budget line in the total card: "62% of budget · 45.000 left" over a progress bar, or a
// "Set a monthly budget" link when there is none. Both open the budget sheet.
import { Target } from 'lucide-react-native';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { formatAmount } from '@expense-tracker/core/lib/money';
import { colors, opacity, radius, size, space, type } from '@expense-tracker/core/theme/tokens';

type Props = {
  totalMinor: number;
  /** null = no budget for this month. */
  budgetMinor: number | null;
  currency: string;
  onPress: () => void;
};

export function BudgetBar({ totalMinor, budgetMinor, currency, onPress }: Props) {
  if (budgetMinor === null) {
    return (
      <Pressable
        accessibilityRole="button"
        accessibilityLabel="Set a monthly budget"
        onPress={onPress}
        hitSlop={space.md}
        style={({ pressed }) => [styles.setLink, pressed && { opacity: opacity.pressed }]}
      >
        <Target size={size.iconSmall} color={colors.primaryText} strokeWidth={2} />
        <Text style={styles.link}>Set a monthly budget</Text>
      </Pressable>
    );
  }

  const percent = Math.round((totalMinor * 100) / budgetMinor);
  const over = totalMinor > budgetMinor;
  const rest = Math.abs(budgetMinor - totalMinor);
  const left = over ? 'Over budget' : `${percent}% of budget`;
  const right = `${formatAmount(rest)} ${over ? 'over' : 'left'}`;

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`${left}: ${formatAmount(totalMinor)} of ${formatAmount(
        budgetMinor,
      )} ${currency}, ${formatAmount(rest)} ${currency} ${over ? 'over' : 'left'}`}
      accessibilityHint="Changes the monthly budget"
      onPress={onPress}
      style={({ pressed }) => [styles.meter, pressed && { opacity: opacity.pressed }]}
    >
      <View style={styles.row}>
        <Text style={[styles.text, over && styles.over]}>{left}</Text>
        <Text style={[styles.amount, over && styles.over]}>{right}</Text>
      </View>
      <View style={styles.track}>
        <View
          style={[
            styles.fill,
            { width: `${Math.min(percent, 100)}%` },
            over && { backgroundColor: colors.error },
          ]}
        />
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  setLink: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.xs,
    minHeight: size.touch,
  },
  link: { ...type.body, color: colors.primaryText },
  meter: { alignSelf: 'stretch', gap: space.sm, paddingTop: space.xs },
  row: { flexDirection: 'row', justifyContent: 'space-between', gap: space.md },
  text: { ...type.body, color: colors.primaryText },
  amount: { ...type.smallAmount, color: colors.primaryText },
  over: { color: colors.error },
  track: {
    height: size.budgetBar,
    borderRadius: radius.pill,
    backgroundColor: colors.surface,
    overflow: 'hidden',
  },
  fill: { height: '100%', borderRadius: radius.pill, backgroundColor: colors.primary },
});
