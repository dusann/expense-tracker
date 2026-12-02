import { Pressable, StyleSheet, Text, View } from 'react-native';

import { colors, radius, shadow, size, space, type } from '@expense-tracker/core/theme/tokens';

type Option<T extends string> = { value: T; label: string };

type Props<T extends string> = {
  options: Option<T>[];
  value: T;
  onChange: (value: T) => void;
};

/** Track with equal-width segments; the active one is white with a soft shadow. */
export function SegmentedControl<T extends string>({ options, value, onChange }: Props<T>) {
  return (
    <View accessibilityRole="tablist" style={styles.track}>
      {options.map((option) => {
        const active = option.value === value;
        return (
          <Pressable
            key={option.value}
            accessibilityRole="tab"
            accessibilityState={{ selected: active }}
            onPress={() => onChange(option.value)}
            hitSlop={{
              top: (size.touch - size.segment) / 2,
              bottom: (size.touch - size.segment) / 2,
            }}
            style={[styles.item, active && styles.active]}
          >
            <Text style={active ? styles.labelActive : styles.label}>{option.label}</Text>
          </Pressable>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  track: {
    flexDirection: 'row',
    gap: space.xs,
    padding: space.xs,
    borderRadius: radius.segmentTrack,
    backgroundColor: colors.segmentedBg,
  },
  item: {
    flex: 1,
    height: size.segment,
    borderRadius: radius.segmentItem,
    alignItems: 'center',
    justifyContent: 'center',
  },
  active: { backgroundColor: colors.surface, ...shadow.segmentActive },
  label: { ...type.segment, color: colors.textSecondary },
  labelActive: { ...type.segmentActive, color: colors.text },
});
