// §7: remind to back up when there's been no backup in 30 days. Tapping it backs up right away.
import { ChevronRight } from 'lucide-react-native';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { useI18n } from '@expense-tracker/core/i18n';
import { colors, size, space, type } from '@expense-tracker/core/theme/tokens';

import { Card } from './Card';
import { IconTile } from './CategoryIcon';

export function BackupReminderCard({
  daysSinceBackup,
  onPress,
}: {
  /** null = never backed up. */
  daysSinceBackup: number | null;
  onPress: () => void;
}) {
  const { t } = useI18n();
  const meta =
    daysSinceBackup === null
      ? t('overview.noBackupYet')
      : t('overview.lastBackup', { count: daysSinceBackup });
  return (
    <Card>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={t('overview.backUpLabel', { meta })}
        accessibilityHint={t('overview.backUpHint')}
        onPress={onPress}
        style={({ pressed }) => [styles.row, pressed && { backgroundColor: colors.bg }]}
      >
        <IconTile icon="upload" tone="neutral" tileSize={size.homeTile} />
        <View style={styles.text}>
          <Text style={styles.title}>{t('overview.backUp')}</Text>
          <Text style={styles.meta}>{meta}</Text>
        </View>
        <ChevronRight size={18} color={colors.textDisabled} strokeWidth={1.5} />
      </Pressable>
    </Card>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
    paddingVertical: 14,
    paddingLeft: space.rowX,
    paddingRight: space.lg,
    backgroundColor: colors.surface,
  },
  text: { flex: 1, gap: 2 },
  title: { ...type.rowTitle, color: colors.text },
  meta: { ...type.meta, color: colors.textSecondary },
});
