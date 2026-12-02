// §7: remind to back up when there's been no backup in 30 days. Tapping it backs up right away.
import { ChevronRight } from 'lucide-react-native';
import { Pressable, StyleSheet, Text, View } from 'react-native';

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
  const meta =
    daysSinceBackup === null
      ? 'No backup yet · data lives only on this device'
      : `Last backup ${daysSinceBackup} days ago`;
  return (
    <Card>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`Back up your data. ${meta}`}
        accessibilityHint="Saves a backup file now"
        onPress={onPress}
        style={({ pressed }) => [styles.row, pressed && { backgroundColor: colors.bg }]}
      >
        <IconTile icon="upload" tone="neutral" tileSize={size.homeTile} />
        <View style={styles.text}>
          <Text style={styles.title}>Back up your data</Text>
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
