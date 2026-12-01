// Home: a single line under the total while generated recurring entries still need an amount
// (F2/F8). Tapping it opens the list to fill them in. Nothing shows when nothing is missing.
import { router } from 'expo-router';
import { ChevronRight, Repeat } from 'lucide-react-native';
import { Pressable, StyleSheet, Text } from 'react-native';

import { colors, opacity, size, space, type } from '@/theme/tokens';

export function RecurringHint({ missing }: { missing: number }) {
  const text = `${missing} recurring ${missing === 1 ? 'needs' : 'need'} an amount`;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={text}
      accessibilityHint="Lists them so you can add the amounts"
      onPress={() => router.push('/recurring/pending')}
      style={({ pressed }) => [styles.row, pressed && { opacity: opacity.pressed }]}
    >
      <Repeat size={size.iconSmall} color={colors.recurringIcon} strokeWidth={1.75} />
      <Text style={styles.text}>{text}</Text>
      <ChevronRight size={size.iconSmall} color={colors.recurringIcon} strokeWidth={1.75} />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  row: {
    alignSelf: 'flex-start',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    minHeight: size.touch,
    // Sits right under the comparison line rather than a full block gap below the total.
    marginTop: -space.md,
  },
  text: { ...type.body, color: colors.recurringTagText },
});
