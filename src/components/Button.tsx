import type { LucideIcon } from 'lucide-react-native';
import { Pressable, StyleSheet, Text } from 'react-native';

import { colors, opacity, radius, size, space, type } from '@/theme/tokens';

type Props = {
  label: string;
  onPress: () => void;
  icon?: LucideIcon;
  disabled?: boolean;
  accessibilityHint?: string;
};

/** The one primary action of a screen or sheet (56 high, brand green). */
export function PrimaryButton({ label, onPress, icon: Icon, disabled, accessibilityHint }: Props) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ disabled: !!disabled }}
      accessibilityHint={accessibilityHint}
      disabled={disabled}
      onPress={onPress}
      style={({ pressed }) => [
        styles.primary,
        pressed && { backgroundColor: colors.primaryPressed },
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

const styles = StyleSheet.create({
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
