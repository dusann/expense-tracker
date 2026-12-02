// Home's budget line in the total card: "62% of budget · 45.000 left" over a progress bar, or a
// "Set a monthly budget" link when there is none. Both open the budget sheet.
import { Target } from 'lucide-react-native';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { useI18n } from '@expense-tracker/core/i18n';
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
  const { t } = useI18n();
  if (budgetMinor === null) {
    return (
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={t('expense.setBudget')}
        onPress={onPress}
        hitSlop={space.md}
        style={({ pressed }) => [styles.setLink, pressed && { opacity: opacity.pressed }]}
      >
        <Target size={size.iconSmall} color={colors.primaryText} strokeWidth={2} />
        <Text style={styles.link}>{t('expense.setBudget')}</Text>
      </Pressable>
    );
  }

  const percent = Math.round((totalMinor * 100) / budgetMinor);
  const over = totalMinor > budgetMinor;
  const rest = Math.abs(budgetMinor - totalMinor);
  const left = over ? t('expense.overBudget') : t('expense.percentOfBudget', { percent });
  const right = t(over ? 'expense.amountOver' : 'expense.amountLeft', {
    amount: formatAmount(rest),
  });

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={t(over ? 'expense.budgetLabelOver' : 'expense.budgetLabelLeft', {
        status: left,
        spent: formatAmount(totalMinor),
        budget: formatAmount(budgetMinor),
        rest: formatAmount(rest),
        currency,
      })}
      accessibilityHint={t('expense.changeBudgetHint')}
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
