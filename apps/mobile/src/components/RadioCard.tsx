import type { PropsWithChildren } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { colors, radius, space, type } from '@expense-tracker/core/theme/tokens';

type Props = PropsWithChildren<{
  title: string;
  subtitle: string;
  selected: boolean;
  onPress: () => void;
}>;

/** Selectable card with a radio dot (07-export-excel.png). `children` show under it when selected. */
export function RadioCard({ title, subtitle, selected, onPress, children }: Props) {
  return (
    <View style={[styles.card, selected && styles.selected]}>
      <Pressable
        accessibilityRole="radio"
        accessibilityState={{ checked: selected }}
        accessibilityLabel={`${title}, ${subtitle}`}
        onPress={onPress}
        style={styles.row}
      >
        <View style={[styles.radio, selected && styles.radioOn]}>
          {selected ? <View style={styles.dot} /> : null}
        </View>
        <View style={styles.text}>
          <Text style={[styles.title, selected && styles.titleOn]}>{title}</Text>
          <Text style={styles.subtitle}>{subtitle}</Text>
        </View>
      </Pressable>
      {selected && children ? <View style={styles.extra}>{children}</View> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.card,
    backgroundColor: colors.surface,
  },
  selected: {
    borderWidth: 1.5,
    borderColor: colors.accent,
    backgroundColor: colors.selectedTintSoft,
  },
  row: {
    minHeight: 60,
    paddingHorizontal: space.lg,
    paddingVertical: space.sm,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
  },
  radio: {
    width: 20,
    height: 20,
    borderRadius: 10,
    borderWidth: 1.5,
    borderColor: colors.textSecondary,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.surface,
  },
  radioOn: { borderColor: colors.primary },
  dot: { width: 10, height: 10, borderRadius: 5, backgroundColor: colors.primary },
  text: { flex: 1, gap: 2 },
  title: { ...type.rowTitle, color: colors.text },
  titleOn: { fontFamily: type.rowTitleStrong.fontFamily },
  subtitle: { ...type.meta, color: colors.textSecondary },
  extra: {
    flexDirection: 'row',
    gap: space.md,
    paddingHorizontal: space.lg,
    paddingBottom: space.lg,
  },
});
