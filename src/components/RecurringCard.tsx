// Home's "Recurring expenses added" card (F2 / F8, 01-home.png). The mockup shows the summary row
// only; entries that still need an amount are listed under it so they can be filled in from Home
// (F8: "listed on Home until the amount is filled in").
import { router } from 'expo-router';
import { ChevronRight } from 'lucide-react-native';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import type { GeneratedSummary } from '@/db/recurring';
import { formatAmount } from '@/lib/money';
import { colors, size, space, type } from '@/theme/tokens';

import { Card } from './Card';
import { IconTile } from './CategoryIcon';

/** Visible once the period's items are generated; after the first week only if something needs an amount. */
export function shouldShowRecurringCard(summary: GeneratedSummary, dayOfPeriod: number): boolean {
  return summary.count > 0 && (summary.needsAmount.length > 0 || dayOfPeriod < 7);
}

export function RecurringCard({
  summary,
  currency,
}: {
  summary: GeneratedSummary;
  currency: string;
}) {
  const missing = summary.needsAmount.length;
  const meta = `${formatAmount(summary.addedMinor)} ${currency}${
    missing ? ` · ${missing} need${missing === 1 ? 's' : ''} an amount` : ''
  }`;

  return (
    <Card>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`Recurring expenses added, ${meta}`}
        accessibilityHint="Opens recurring expenses"
        onPress={() => router.push('/recurring')}
        style={({ pressed }) => [styles.header, pressed && styles.pressed]}
      >
        <IconTile icon="repeat" tileSize={size.homeTile} />
        <View style={styles.text}>
          <Text style={styles.title}>Recurring expenses added</Text>
          <Text style={styles.meta}>{meta}</Text>
        </View>
        <ChevronRight size={18} color={colors.textDisabled} strokeWidth={1.5} />
      </Pressable>
      {summary.needsAmount.map((entry) => {
        const name = entry.note ?? entry.categoryName ?? 'Recurring expense';
        return (
          <Pressable
            key={entry.id}
            accessibilityRole="button"
            accessibilityLabel={`${name} needs an amount`}
            accessibilityHint="Opens it to add the amount"
            onPress={() => router.push({ pathname: '/add', params: { id: entry.id } })}
            style={({ pressed }) => [styles.row, pressed && styles.pressed]}
          >
            <Text style={styles.rowName} numberOfLines={1}>
              {name}
            </Text>
            <Text style={styles.action}>Add amount</Text>
          </Pressable>
        );
      })}
    </Card>
  );
}

const styles = StyleSheet.create({
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
    paddingVertical: 14,
    paddingLeft: space.rowX,
    paddingRight: space.lg,
    backgroundColor: colors.surface,
  },
  pressed: { backgroundColor: colors.bg },
  text: { flex: 1, gap: 2 },
  title: { ...type.rowTitle, color: colors.text },
  meta: { ...type.meta, color: colors.textSecondary },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    minHeight: size.touch,
    paddingVertical: space.sm,
    paddingLeft: 70,
    paddingRight: space.rowX,
    borderTopWidth: 1,
    borderTopColor: colors.divider,
    backgroundColor: colors.surface,
  },
  rowName: { ...type.listItem, color: colors.text, flex: 1 },
  action: { ...type.body, color: colors.primaryText },
});
