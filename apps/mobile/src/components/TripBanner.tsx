// F9 Home banner while a trip is active.
import { router } from 'expo-router';
import { ChevronRight } from 'lucide-react-native';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { formatAmount } from '@expense-tracker/core/lib/money';
import { colors, size, space, type } from '@expense-tracker/core/theme/tokens';

import { Card } from './Card';
import { IconTile } from './CategoryIcon';

export function TripBanner({
  id,
  name,
  totalMinor,
  days,
  currency,
}: {
  id: string;
  name: string;
  totalMinor: number;
  days: number;
  currency: string;
}) {
  const meta = `${formatAmount(totalMinor)} ${currency} so far · day ${days}`;
  return (
    <Card>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`On a trip: ${name}, ${meta}`}
        accessibilityHint="Opens the trip"
        onPress={() => router.push({ pathname: '/trips/[id]', params: { id } })}
        style={({ pressed }) => [styles.row, pressed && { backgroundColor: colors.bg }]}
      >
        <IconTile icon="plane" tone="brand" tileSize={size.homeTile} />
        <View style={styles.text}>
          <Text style={styles.title} numberOfLines={1}>
            On a trip: {name}
          </Text>
          <Text style={styles.meta}>{meta}</Text>
        </View>
        <ChevronRight size={18} color={colors.textDisabled} strokeWidth={1.5} />
      </Pressable>
    </Card>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
    paddingVertical: 14,
    paddingLeft: space.rowX,
    paddingRight: space.lg,
    backgroundColor: colors.surface,
  },
  text: { flex: 1, gap: 2 },
  title: { ...type.rowTitle, color: colors.text },
  meta: { ...type.meta, color: colors.textSecondary },
});
