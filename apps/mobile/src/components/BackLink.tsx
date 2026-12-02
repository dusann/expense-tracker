import { router } from 'expo-router';
import { ChevronLeft } from 'lucide-react-native';
import { Pressable, StyleSheet, Text } from 'react-native';

import type { Href } from 'expo-router';
import { useI18n } from '@expense-tracker/core/i18n';
import { colors, opacity, size, space, type } from '@expense-tracker/core/theme/tokens';

/** "‹ Settings" link at the top of pushed screens. Falls back to `fallback` after a deep link. */
export function BackLink({ label, fallback }: { label: string; fallback: Href }) {
  const { t } = useI18n();
  return (
    <Pressable
      accessibilityRole="link"
      accessibilityLabel={t('shell.backTo', { label })}
      onPress={() => (router.canGoBack() ? router.back() : router.replace(fallback))}
      style={({ pressed }) => [styles.link, pressed && { opacity: opacity.pressed }]}
    >
      <ChevronLeft size={20} color={colors.primaryText} strokeWidth={1.75} />
      <Text style={styles.label}>{label}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  link: {
    alignSelf: 'flex-start',
    height: size.touch,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 2,
    marginLeft: -space.sm,
    paddingRight: space.sm,
  },
  label: { ...type.rowTitle, color: colors.primaryText },
});
