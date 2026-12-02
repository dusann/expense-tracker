// Home: a full-width bar under the total while generated recurring entries still need an amount
// (F2/F8). Tapping it opens the list to fill them in. Nothing shows when nothing is missing.
import { router } from 'expo-router';
import { ChevronRight } from 'lucide-react-native';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { colors, opacity, radius, size, space, type } from '@expense-tracker/core/theme/tokens';

export function RecurringHint({ missing }: { missing: number }) {
  const one = missing === 1;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`${missing} recurring ${one ? 'needs' : 'need'} an amount`}
      accessibilityHint="Lists them so you can add the amounts"
      onPress={() => router.push('/recurring/pending')}
      style={({ pressed }) => [styles.bar, pressed && { opacity: opacity.pressed }]}
    >
      <View style={styles.badge}>
        <Text style={styles.count}>{missing}</Text>
      </View>
      <Text style={styles.text} numberOfLines={1}>
        {one ? 'Fill in a recurring amount' : 'Fill in recurring amounts'}
      </Text>
      <ChevronRight size={size.iconSmall} color={colors.recurringTagText} strokeWidth={2} />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  bar: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.md,
    minHeight: size.buttonSecondary,
    paddingHorizontal: space.lg,
    borderRadius: radius.button,
    backgroundColor: colors.recurringTint,
    // Belongs to the total card above, so it sits a little closer than the next block.
    marginTop: -space.sm,
  },
  badge: {
    minWidth: size.tag,
    height: size.tag,
    paddingHorizontal: 6,
    borderRadius: radius.pill,
    backgroundColor: colors.recurringIcon,
    alignItems: 'center',
    justifyContent: 'center',
  },
  count: { ...type.tag, color: colors.onPrimary },
  text: { ...type.body, color: colors.recurringTagText, flex: 1 },
});
