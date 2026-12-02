import { Pressable, StyleSheet, Text } from 'react-native';

import { colors, fonts, radius, size, space, type } from '@expense-tracker/core/theme/tokens';

import { GroupDot } from './GroupDot';

type Props = {
  label: string;
  /** Group colour; null = Uncategorized outline dot; omitted = no dot (e.g. "All"). */
  color?: string | null;
  selected: boolean;
  onPress: () => void;
};

export function CategoryChip({ label, color, selected, onPress }: Props) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ selected }}
      onPress={onPress}
      hitSlop={TOUCH_SLOP}
      style={[styles.chip, selected && styles.selected]}
    >
      {color !== undefined ? <GroupDot color={color} size={size.chipDot} /> : null}
      <Text style={[styles.label, selected && styles.labelSelected]}>{label}</Text>
    </Pressable>
  );
}

/** Chips are 40 high (design); the slop makes the touch area 44. */
const TOUCH_SLOP = { top: (size.touch - size.chip) / 2, bottom: (size.touch - size.chip) / 2 };

const styles = StyleSheet.create({
  chip: {
    height: size.chip,
    paddingHorizontal: space.lg,
    borderRadius: radius.pill,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surface,
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.sm,
  },
  selected: { borderWidth: 1.5, borderColor: colors.accent, backgroundColor: colors.selectedTint },
  label: { ...type.body, color: colors.text },
  labelSelected: { fontFamily: fonts.semibold, color: colors.primaryPressed },
});
