// Sheet opened from Home's recurring hint: the generated entries still waiting for an amount.
import { router } from 'expo-router';
import { ChevronRight } from 'lucide-react-native';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { IconTile } from '@/components/CategoryIcon';
import { Sheet } from '@/components/Sheet';
import { generatedSummary } from '@expense-tracker/core/db/recurring';
import { getMonthStartDay } from '@expense-tracker/core/db/repository';
import { useDbQuery } from '@expense-tracker/core/hooks/useDbQuery';
import { useI18n } from '@expense-tracker/core/i18n';
import { periodKeyFor } from '@expense-tracker/core/lib/dates';
import { colors, size, space, type } from '@expense-tracker/core/theme/tokens';

function close() {
  if (router.canGoBack()) router.back();
  else router.replace('/');
}

export default function PendingRecurringScreen() {
  const { t } = useI18n();
  const pending = useDbQuery((db) => {
    const key = periodKeyFor(new Date(), getMonthStartDay(db));
    return generatedSummary(db, key).needsAmount;
  });

  return (
    <Sheet title={t('expense.needsAmountTitle')} onClose={close}>
      <View>
        {pending.length === 0 ? (
          <Text style={styles.done}>{t('expense.allHaveAmount')}</Text>
        ) : (
          pending.map((entry, i) => {
            const name = entry.note ?? entry.categoryName ?? t('expense.recurringExpense');
            return (
              <Pressable
                key={entry.id}
                accessibilityRole="button"
                accessibilityLabel={t('expense.addAmountFor', { name })}
                // Swap this sheet for the expense sheet; saving there returns to Home.
                onPress={() => router.replace({ pathname: '/add', params: { id: entry.id } })}
                style={({ pressed }) => [
                  styles.row,
                  i > 0 && styles.divider,
                  pressed && { backgroundColor: colors.bg },
                ]}
              >
                <IconTile icon="repeat" />
                <View style={styles.text}>
                  <Text style={styles.name}>{name}</Text>
                  {entry.categoryName && entry.categoryName !== name ? (
                    <Text style={styles.meta}>{entry.categoryName}</Text>
                  ) : null}
                </View>
                <Text style={styles.action}>{t('common.addAmount')}</Text>
              </Pressable>
            );
          })
        )}
        <Pressable
          accessibilityRole="link"
          onPress={() => router.replace('/recurring')}
          style={({ pressed }) => [styles.link, pressed && { backgroundColor: colors.bg }]}
        >
          <Text style={styles.linkText}>{t('expense.allRecurring')}</Text>
          <ChevronRight size={size.iconSmall} color={colors.primaryText} strokeWidth={1.75} />
        </Pressable>
      </View>
    </Sheet>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.md,
    minHeight: size.buttonPrimary,
    paddingVertical: space.sm,
  },
  divider: { borderTopWidth: 1, borderTopColor: colors.divider },
  text: { flex: 1, gap: 2 },
  name: { ...type.rowTitle, color: colors.text },
  meta: { ...type.small, color: colors.textSecondary },
  action: { ...type.body, color: colors.primaryText },
  done: { ...type.meta, color: colors.textSecondary, paddingVertical: space.md },
  link: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: space.xs,
    minHeight: size.touch,
    marginTop: space.sm,
  },
  linkText: { ...type.body, color: colors.primaryText },
});
