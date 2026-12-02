import { Calendar } from 'lucide-react-native';
import { StyleSheet, Text, View } from 'react-native';

import { useI18n } from '@expense-tracker/core/i18n';
import { formatWhen, parseLocalIso } from '@expense-tracker/core/lib/dates';
import { colors, radius, size, space, type } from '@expense-tracker/core/theme/tokens';

/** Props shared by every platform's DateField. */
export type DateFieldProps = {
  /** Local ISO date-time. */
  value: string;
  onChange: (value: string) => void;
  now: Date;
  /** 'date' picks a day only (value at 00:00). Default 'datetime'. */
  mode?: 'datetime' | 'date';
  /** Field label; default 'Date' (in the current language). */
  label?: string;
};

/** 'Nov 30' this year, 'Dec 31, 2025' otherwise — short enough for two fields side by side. */
const dateOnly = (iso: string, now: Date, locale: string) => {
  const date = parseLocalIso(iso);
  return new Intl.DateTimeFormat(locale, {
    day: 'numeric',
    month: 'short',
    ...(date.getFullYear() !== now.getFullYear() && { year: 'numeric' }),
  }).format(date);
};

/** The visible field: calendar icon + "Today, 14:32". Platform files add the picker. */
export function DateFieldFace({
  value,
  now,
  mode = 'datetime',
}: Pick<DateFieldProps, 'value' | 'now' | 'mode'>) {
  const { locale } = useI18n();
  return (
    <View style={styles.face}>
      <Calendar size={size.iconSmall} color={colors.textSecondary} strokeWidth={1.5} />
      <Text style={styles.text} numberOfLines={1}>
        {mode === 'date'
          ? dateOnly(value, now, locale)
          : formatWhen(value, now, { withTime: 'always', locale })}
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
