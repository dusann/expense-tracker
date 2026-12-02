import { ChevronRight, type LucideIcon } from 'lucide-react-native';
import type { PropsWithChildren } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { colors, size, space, type } from '@expense-tracker/core/theme/tokens';

import { Card } from './Card';

type RowProps = {
  icon: LucideIcon;
  label: string;
  value?: string;
  onPress: () => void;
  divider?: boolean;
};

/** 56-high settings row: icon, label, value, chevron. */
export function SettingsRow({ icon: Icon, label, value, onPress, divider }: RowProps) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={value ? `${label}, ${value}` : label}
      onPress={onPress}
      style={({ pressed }) => [
        styles.row,
        divider && styles.divider,
        pressed && { backgroundColor: colors.bg },
      ]}
    >
      <Icon size={size.icon} color={colors.text} strokeWidth={1.5} />
      <Text style={styles.label}>{label}</Text>
      {value ? <Text style={styles.value}>{value}</Text> : null}
      <ChevronRight size={18} color={colors.textDisabled} strokeWidth={1.5} />
    </Pressable>
  );
}

/** Uppercase section label above a card of rows. */
export function SettingsSection({ label, children }: PropsWithChildren<{ label: string }>) {
  return (
    <View style={styles.section}>
      <Text accessibilityRole="header" style={styles.sectionLabel}>
        {label}
      </Text>
      <Card>{children}</Card>
    </View>
  );
}

const styles = StyleSheet.create({
  section: { gap: space.sm },
  sectionLabel: { ...type.label, color: colors.textSecondary },
  row: {
    minHeight: size.settingsRow,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
    paddingLeft: space.rowX,
    paddingRight: space.lg,
    paddingVertical: space.sm,
    backgroundColor: colors.surface,
  },
  divider: { borderTopWidth: 1, borderTopColor: colors.divider },
  label: { ...type.input, color: colors.text, flex: 1 },
  value: { ...type.input, color: colors.textSecondary },
});
