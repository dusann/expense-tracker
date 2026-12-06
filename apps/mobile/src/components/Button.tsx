import type { LucideIcon } from 'lucide-react-native';
import { Pressable, StyleSheet, Text } from 'react-native';

import { colors, opacity, radius, size, space, type } from '@expense-tracker/core/theme/tokens';

type Props = {
  label: string;
  onPress: () => void;
  icon?: LucideIcon;
  disabled?: boolean;
  accessibilityHint?: string;
};

/**
 * The one primary action of a screen or sheet (56 high, brand green). `tone="dark"` is its near-black
 * twin, for a second equally strong action beside it (the scan success screen's Close).
 */
export function PrimaryButton({
  label,
  onPress,
  icon: Icon,
  disabled,
  accessibilityHint,
  tone = 'primary',
}: Props & { tone?: 'primary' | 'dark' }) {
  const dark = tone === 'dark';
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ disabled: !!disabled }}
      accessibilityHint={accessibilityHint}
      disabled={disabled}
      onPress={onPress}
      style={({ pressed }) => [
        styles.primary,
        dark && { backgroundColor: colors.text },
        pressed &&
          (dark ? { opacity: opacity.pressed } : { backgroundColor: colors.primaryPressed }),
        disabled && { opacity: opacity.disabled },
      ]}
    >
      {Icon ? <Icon size={size.icon} color={colors.onPrimary} strokeWidth={1.75} /> : null}
      <Text style={styles.primaryLabel}>{label}</Text>
    </Pressable>
  );
}

type IconButtonProps = {
  icon: LucideIcon;
  accessibilityLabel: string;
  onPress: () => void;
  disabled?: boolean;
  color?: string;
};

/** 44 × 44 icon-only button (close, chevrons, delete). */
export function IconButton({
  icon: Icon,
  accessibilityLabel,
  onPress,
  disabled,
  color = colors.text,
}: IconButtonProps) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel}
      accessibilityState={{ disabled: !!disabled }}
      disabled={disabled}
      onPress={onPress}
      hitSlop={space.xs}
      style={({ pressed }) => [styles.icon, pressed && { opacity: opacity.pressed }]}
    >
      <Icon size={size.icon} color={disabled ? colors.textDisabled : color} strokeWidth={1.5} />
    </Pressable>
  );
}

/** Round icon button with a filled background (Home header placeholders). */
export function CircleIconButton({
  icon: Icon,
  accessibilityLabel,
  onPress,
  color,
  backgroundColor,
  bordered,
}: {
  icon: LucideIcon;
  accessibilityLabel: string;
  onPress: () => void;
  color: string;
  backgroundColor: string;
  bordered?: boolean;
}) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel}
      onPress={onPress}
      hitSlop={(size.touch - size.homeTile) / 2}
      style={({ pressed }) => [
        styles.circle,
        { backgroundColor },
        bordered && styles.circleBorder,
        pressed && { opacity: opacity.pressed },
      ]}
    >
      <Icon size={size.iconSmall + 2} color={color} strokeWidth={1.75} />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  circle: {
    width: size.homeTile,
    height: size.homeTile,
    borderRadius: radius.pill,
    alignItems: 'center',
    justifyContent: 'center',
  },
  circleBorder: { borderWidth: 1, borderColor: colors.border },
  primary: {
    height: size.buttonPrimary,
    borderRadius: radius.button,
    backgroundColor: colors.primary,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: space.sm,
  },
  primaryLabel: { ...type.button, color: colors.onPrimary },
  icon: {
    width: size.touch,
    height: size.touch,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: radius.segmentItem,
  },
});

/** Outline button for a screen's secondary action (52 high, 1.5 px brand border). */
export function SecondaryButton({
  label,
  onPress,
  icon: Icon,
  disabled,
  accessibilityHint,
}: Props) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ disabled: !!disabled }}
      accessibilityHint={accessibilityHint}
      disabled={disabled}
      onPress={onPress}
      style={({ pressed }) => [
        secondary.button,
        pressed && { backgroundColor: colors.selectedTintSoft },
        disabled && { opacity: opacity.disabled },
      ]}
    >
      {Icon ? <Icon size={20} color={colors.primaryText} strokeWidth={1.75} /> : null}
      <Text style={secondary.label}>{label}</Text>
    </Pressable>
  );
}

const secondary = StyleSheet.create({
  button: {
    height: size.buttonSecondary,
    borderRadius: radius.button,
    borderWidth: 1.5,
    borderColor: colors.primary,
    backgroundColor: colors.surface,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: space.sm,
  },
  label: { ...type.buttonSecondary, color: colors.primaryText },
});
