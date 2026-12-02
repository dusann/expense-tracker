import { StyleSheet, Text, View } from 'react-native';

import { useI18n } from '@expense-tracker/core/i18n';
import { colors, radius, size, type } from '@expense-tracker/core/theme/tokens';

const variants = {
  varies: {
    backgroundColor: colors.recurringTint,
    color: colors.recurringTagText,
    label: 'common.varies',
  },
  paused: {
    backgroundColor: colors.neutralTint,
    color: colors.textSecondary,
    label: 'common.paused',
  },
  archived: {
    backgroundColor: colors.neutralTint,
    color: colors.textSecondary,
    label: 'shell.archived',
  },
} as const;

/** Small pill: "Varies" (violet), "Paused" or "Archived" (neutral). */
export function Tag({ variant }: { variant: keyof typeof variants }) {
  const { t } = useI18n();
  const v = variants[variant];
  return (
    <View style={[styles.tag, { backgroundColor: v.backgroundColor }]}>
      <Text style={[styles.text, { color: v.color }]}>{t(v.label)}</Text>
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
