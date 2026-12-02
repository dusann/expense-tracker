import { StyleSheet, Text, View } from 'react-native';

import { colors, radius, size, type } from '@expense-tracker/core/theme/tokens';

const variants = {
  varies: {
    backgroundColor: colors.recurringTint,
    color: colors.recurringTagText,
    label: 'Varies',
  },
  paused: { backgroundColor: colors.neutralTint, color: colors.textSecondary, label: 'Paused' },
  archived: { backgroundColor: colors.neutralTint, color: colors.textSecondary, label: 'Archived' },
} as const;

/** Small pill: "Varies" (violet), "Paused" or "Archived" (neutral). */
export function Tag({ variant }: { variant: keyof typeof variants }) {
  const v = variants[variant];
  return (
    <View style={[styles.tag, { backgroundColor: v.backgroundColor }]}>
      <Text style={[styles.text, { color: v.color }]}>{v.label}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  tag: {
    height: size.tag,
    paddingHorizontal: 10,
    borderRadius: radius.pill,
    alignItems: 'center',
    justifyContent: 'center',
  },
  text: { ...type.tag },
});
