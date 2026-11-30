import { Calendar } from 'lucide-react-native';
import { StyleSheet, Text, View } from 'react-native';

import { formatWhen } from '@/lib/dates';
import { colors, radius, size, space, type } from '@/theme/tokens';

/** Props shared by every platform's DateField. */
export type DateFieldProps = {
  /** Local ISO date-time. */
  value: string;
  onChange: (value: string) => void;
  now: Date;
};

/** The visible field: calendar icon + "Today, 14:32". Platform files add the picker. */
export function DateFieldFace({ value, now }: Pick<DateFieldProps, 'value' | 'now'>) {
  return (
    <View style={styles.face}>
      <Calendar size={size.iconSmall} color={colors.textSecondary} strokeWidth={1.5} />
      <Text style={styles.text} numberOfLines={1}>
        {formatWhen(value, now, { withTime: 'always' })}
      </Text>
    </View>
  );
}

export const dateFieldStyles = StyleSheet.create({
  wrap: { gap: 6 },
  label: { ...type.fieldLabel, color: colors.textSecondary },
});

const styles = StyleSheet.create({
  face: {
    height: size.input,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.input,
    paddingHorizontal: space.md,
    backgroundColor: colors.surface,
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.sm,
  },
  text: { ...type.input, color: colors.text },
});
