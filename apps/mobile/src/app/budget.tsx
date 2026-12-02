// Monthly budget sheet (?month=YYYY-MM, from Home). The budget applies from that month on.
import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { PrimaryButton, SecondaryButton } from '@/components/Button';
import { AmountField, FieldLabel } from '@/components/FormFields';
import { Sheet } from '@/components/Sheet';
import { getBudget, setBudget } from '@expense-tracker/core/db/budgets';
import { getDb } from '@expense-tracker/core/db/client';
import { getCurrency, getMonthStartDay } from '@expense-tracker/core/db/repository';
import { formatMonthName, periodKeyFor } from '@expense-tracker/core/lib/dates';
import { inputFromMinor } from '@expense-tracker/core/lib/keypad';
import { formatAmount, parseAmountInput } from '@expense-tracker/core/lib/money';
import { useUiStore } from '@expense-tracker/core/store/ui';
import { colors, space, type } from '@expense-tracker/core/theme/tokens';

function close() {
  if (router.canGoBack()) router.back();
  else router.replace('/');
}

export default function BudgetScreen() {
  const params = useLocalSearchParams<{ month?: string }>();
  const showToast = useUiStore((s) => s.showToast);
  const [initial] = useState(() => {
    const db = getDb();
    const month = params.month ?? periodKeyFor(new Date(), getMonthStartDay(db));
    return { month, budget: getBudget(db, month), currency: getCurrency(db) };
  });
  const [amount, setAmount] = useState(
    initial.budget === null ? '' : inputFromMinor(initial.budget),
  );
  const amountMinor = parseAmountInput(amount);
  const monthName = formatMonthName(initial.month);

  const save = (value: number | null) => {
    setBudget(getDb(), initial.month, value);
    close();
    showToast({
      message:
        value === null
          ? `No budget from ${monthName}`
          : `Budget ${formatAmount(value)} ${initial.currency} a month`,
    });
  };

  return (
    <Sheet title="Monthly budget" onClose={close}>
      <View style={styles.content}>
        <View style={styles.field}>
          <FieldLabel>Budget each month</FieldLabel>
          <AmountField
            value={amount}
            onChange={setAmount}
            currency={initial.currency}
            accessibilityLabel="Budget each month"
          />
        </View>
        <Text style={styles.hint}>
          From {monthName} on, until you change it. Home shows how much of it you’ve spent.
        </Text>
        <PrimaryButton
          label="Save"
          onPress={() => save(amountMinor)}
          disabled={amountMinor === null || amountMinor <= 0}
        />
        {initial.budget !== null ? (
          <SecondaryButton label="Remove budget" onPress={() => save(null)} />
        ) : null}
      </View>
    </Sheet>
  );
}

const styles = StyleSheet.create({
  content: { gap: space.xl },
  field: { gap: space.sm },
  hint: { ...type.meta, color: colors.textSecondary },
});
