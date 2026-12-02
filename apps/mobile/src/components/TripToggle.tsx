import { Check, Plane } from 'lucide-react-native';
import { Pressable, StyleSheet, Text } from 'react-native';

import { useI18n } from '@expense-tracker/core/i18n';
import { colors, fonts, radius, size, space, type } from '@expense-tracker/core/theme/tokens';

/** F9: tags the expense with a trip. On by default while the trip is active. */
export function TripToggle({
  name,
  value,
  onChange,
}: {
  name: string;
  value: boolean;
  onChange: (value: boolean) => void;
}) {
  const { t } = useI18n();
  return (
    <Pressable
      accessibilityRole="switch"
      accessibilityState={{ checked: value }}
      accessibilityLabel={t('expense.trip', { name })}
      onPress={() => onChange(!value)}
      hitSlop={{ top: 4, bottom: 4 }}
      style={[styles.pill, value && styles.on]}
    >
      <Plane
        size={size.iconSmall}
        color={value ? colors.primaryPressed : colors.textSecondary}
        strokeWidth={1.5}
      />
      <Text style={[styles.label, value && styles.labelOn]} numberOfLines={1}>
        {value ? name : t('expense.addToTrip', { name })}
      </Text>
      {value ? <Check size={size.iconSmall} color={colors.primaryPressed} strokeWidth={2} /> : null}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  pill: {
    alignSelf: 'flex-start',
    height: size.segment,
    maxWidth: '100%',
    paddingHorizontal: space.md,
    borderRadius: radius.pill,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surface,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  on: { borderWidth: 1.5, borderColor: colors.accent, backgroundColor: colors.selectedTint },
  label: { ...type.body, color: colors.textSecondary, flexShrink: 1 },
  labelOn: { fontFamily: fonts.semibold, color: colors.primaryPressed },
});
