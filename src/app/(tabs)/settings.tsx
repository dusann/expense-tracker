// Settings (06-settings.png). Rows appear as their features land: Recurring expenses (M5),
// Export to Excel (M6); categories, preferences and backup follow in M7.
import Constants from 'expo-constants';
import { router } from 'expo-router';
import { FileSpreadsheet, Repeat } from 'lucide-react-native';
import { StyleSheet, Text } from 'react-native';

import { Screen } from '@/components/Screen';
import { SettingsRow, SettingsSection } from '@/components/SettingsRow';
import { recurringOverview } from '@/db/recurring';
import { useDbQuery } from '@/hooks/useDbQuery';
import { formatAmount } from '@/lib/money';
import { colors, space, type } from '@/theme/tokens';

export default function SettingsScreen() {
  const overview = useDbQuery(recurringOverview);
  const version = Constants.expoConfig?.version ?? '1.0';

  return (
    <Screen title="Settings" gap={space.xxl}>
      <SettingsSection label="Categories">
        <SettingsRow
          icon={Repeat}
          label="Recurring expenses"
          value={`${formatAmount(overview.monthlyTotalMinor)} / mo`}
          onPress={() => router.push('/recurring')}
        />
      </SettingsSection>
      <SettingsSection label="Data">
        <SettingsRow
          icon={FileSpreadsheet}
          label="Export to Excel"
          onPress={() => router.push('/export')}
        />
      </SettingsSection>
      <Text style={styles.version}>Version {version} · Data stays on this phone</Text>
    </Screen>
  );
}

const styles = StyleSheet.create({
  version: { ...type.small, color: colors.textSecondary, alignSelf: 'center' },
});
