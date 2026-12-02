// Settings (06-settings.png).
import Constants from 'expo-constants';
import { router } from 'expo-router';
import {
  Calendar,
  CircleDollarSign,
  Download,
  FileSpreadsheet,
  Plane,
  Repeat,
  Tag,
  Upload,
} from 'lucide-react-native';
import { useState } from 'react';
import { StyleSheet, Text } from 'react-native';

import { applyBackup, pickBackup, runBackup } from '@/backup/actions';
import { ConfirmSheet } from '@/components/ConfirmSheet';
import { OptionSheet } from '@/components/OptionSheet';
import { Screen } from '@/components/Screen';
import { SettingsRow, SettingsSection } from '@/components/SettingsRow';
import { type Backup, InvalidBackupError } from '@expense-tracker/core/db/backup';
import { categoryTree } from '@expense-tracker/core/db/categories';
import { getDb } from '@expense-tracker/core/db/client';
import { recurringOverview } from '@expense-tracker/core/db/recurring';
import {
  getCurrency,
  getMonthStartDay,
  setMonthStartDay,
  setSetting,
} from '@expense-tracker/core/db/repository';
import { getActiveTrip } from '@expense-tracker/core/db/trips';
import { useDbQuery } from '@expense-tracker/core/hooks/useDbQuery';
import { CURRENCIES } from '@expense-tracker/core/lib/currencies';
import { formatDayMonth, ordinal } from '@expense-tracker/core/lib/dates';
import { formatAmount } from '@expense-tracker/core/lib/money';
import { useUiStore } from '@expense-tracker/core/store/ui';
import { colors, space, type } from '@expense-tracker/core/theme/tokens';

const DAYS = Array.from({ length: 28 }, (_, i) => ({ value: i + 1, label: `Day ${i + 1}` }));

export default function SettingsScreen() {
  const showToast = useUiStore((s) => s.showToast);
  const [picker, setPicker] = useState<'currency' | 'monthStart' | null>(null);
  const [pendingRestore, setPendingRestore] = useState<Backup | null>(null);

  const backUp = async () => {
    try {
      const fileName = await runBackup();
      showToast({ message: `Backed up to ${fileName}` });
    } catch (error) {
      showToast({ message: `Backup failed: ${error instanceof Error ? error.message : error}` });
    }
  };

  const chooseBackup = async () => {
    try {
      const backup = await pickBackup();
      if (backup) setPendingRestore(backup);
    } catch (error) {
      showToast({
        message:
          error instanceof InvalidBackupError
            ? `Can’t restore: ${error.message}`
            : `Couldn’t read the file: ${error instanceof Error ? error.message : error}`,
      });
    }
  };

  const restore = () => {
    if (!pendingRestore) return;
    applyBackup(pendingRestore);
    setPendingRestore(null);
    showToast({ message: `Restored the backup from ${formatDayMonth(pendingRestore.createdAt)}` });
  };
  const data = useDbQuery((db) => ({
    groups: categoryTree(db).filter((g) => !g.archived).length,
    recurring: recurringOverview(db).monthlyTotalMinor,
    currency: getCurrency(db),
    monthStartDay: getMonthStartDay(db),
    activeTrip: getActiveTrip(db)?.name,
  }));
  const version = Constants.expoConfig?.version ?? '1.0';

  return (
    <Screen title="Settings" gap={space.xxl}>
      <SettingsSection label="Categories">
        <SettingsRow
          icon={Tag}
          label="Manage categories"
          value={`${data.groups} ${data.groups === 1 ? 'category' : 'categories'}`}
          onPress={() => router.push('/categories')}
        />
        <SettingsRow
          icon={Repeat}
          label="Recurring expenses"
          value={`${formatAmount(data.recurring)} / mo`}
          onPress={() => router.push('/recurring')}
          divider
        />
        <SettingsRow
          icon={Plane}
          label="Trips"
          value={data.activeTrip ?? 'None active'}
          onPress={() => router.push('/trips')}
          divider
        />
      </SettingsSection>

      <SettingsSection label="Preferences">
        <SettingsRow
          icon={CircleDollarSign}
          label="Currency"
          value={data.currency}
          onPress={() => setPicker('currency')}
        />
        <SettingsRow
          icon={Calendar}
          label="Month starts on"
          value={`Day ${data.monthStartDay}`}
          onPress={() => setPicker('monthStart')}
          divider
        />
      </SettingsSection>

      <SettingsSection label="Data">
        <SettingsRow
          icon={FileSpreadsheet}
          label="Export to Excel"
          onPress={() => router.push('/export')}
        />
        <SettingsRow icon={Upload} label="Back up to file" onPress={backUp} divider />
        <SettingsRow icon={Download} label="Restore from backup" onPress={chooseBackup} divider />
      </SettingsSection>

      <Text style={styles.version}>Version {version} · Data stays on this phone</Text>

      <OptionSheet
        visible={picker === 'currency'}
        title="Currency"
        options={CURRENCIES}
        value={data.currency}
        onSelect={(currency) => {
          setSetting(getDb(), 'currency', currency);
          showToast({ message: `Currency set to ${currency}. Amounts aren’t converted.` });
        }}
        onClose={() => setPicker(null)}
      />
      <OptionSheet
        visible={picker === 'monthStart'}
        title="Month starts on"
        options={DAYS}
        value={data.monthStartDay}
        onSelect={(day) => {
          setMonthStartDay(getDb(), day);
          showToast({ message: `Months now start on the ${ordinal(day)}` });
        }}
        onClose={() => setPicker(null)}
      />
      <ConfirmSheet
        visible={pendingRestore !== null}
        title="Restore from backup?"
        message={
          pendingRestore
            ? `Everything in the app is replaced by the backup from ${formatDayMonth(
                pendingRestore.createdAt,
              )} (${pendingRestore.expenses.length} expenses). This can’t be undone.`
            : ''
        }
        confirmLabel="Replace all data"
        onConfirm={restore}
        onCancel={() => setPendingRestore(null)}
      />
    </Screen>
  );
}

const styles = StyleSheet.create({
  version: { ...type.small, color: colors.textSecondary, alignSelf: 'center' },
});
