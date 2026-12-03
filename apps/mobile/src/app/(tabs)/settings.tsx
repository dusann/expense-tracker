// Settings (06-settings.png).
import Constants from 'expo-constants';
import { router } from 'expo-router';
import {
  Calendar,
  CircleDollarSign,
  Download,
  FileSpreadsheet,
  Languages,
  Plane,
  ReceiptText,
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
import { type Backup, backupErrorText, InvalidBackupError } from '@expense-tracker/core/db/backup';
import { categoryTree } from '@expense-tracker/core/db/categories';
import { getDb } from '@expense-tracker/core/db/client';
import { setLanguage } from '@expense-tracker/core/db/language';
import {
  receiptDefaultCategory,
  setReceiptDefaultCategory,
} from '@expense-tracker/core/db/receipts';
import { recurringOverview } from '@expense-tracker/core/db/recurring';
import {
  getCurrency,
  getMonthStartDay,
  listGroups,
  setMonthStartDay,
  setSetting,
} from '@expense-tracker/core/db/repository';
import { getActiveTrip } from '@expense-tracker/core/db/trips';
import { useDbQuery } from '@expense-tracker/core/hooks/useDbQuery';
import { currentLocale, LANGUAGES, t as tNow, useI18n } from '@expense-tracker/core/i18n';
import { CURRENCIES } from '@expense-tracker/core/lib/currencies';
import { formatDayMonth, ordinal } from '@expense-tracker/core/lib/dates';
import { formatAmount } from '@expense-tracker/core/lib/money';
import { useUiStore } from '@expense-tracker/core/store/ui';
import { colors, space, type } from '@expense-tracker/core/theme/tokens';

const DAYS = Array.from({ length: 28 }, (_, i) => i + 1);

const errorText = (error: unknown) => (error instanceof Error ? error.message : String(error));

export default function SettingsScreen() {
  const { t, language, locale } = useI18n();
  const showToast = useUiStore((s) => s.showToast);
  const [picker, setPicker] = useState<
    'currency' | 'monthStart' | 'language' | 'receiptCategory' | null
  >(null);
  const [pendingRestore, setPendingRestore] = useState<Backup | null>(null);

  const backUp = async () => {
    try {
      const fileName = await runBackup();
      showToast({ message: t('settings.backedUp', { fileName }) });
    } catch (error) {
      showToast({ message: t('settings.backupFailed', { error: errorText(error) }) });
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
            ? t('settings.cantRestore', { reason: backupErrorText(error, language) })
            : t('settings.cantReadFile', { error: errorText(error) }),
      });
    }
  };

  const restore = () => {
    if (!pendingRestore) return;
    applyBackup(pendingRestore);
    setPendingRestore(null);
    // The backup may have switched the language, so translate after restoring.
    showToast({
      message: tNow('settings.restored', {
        date: formatDayMonth(pendingRestore.createdAt, currentLocale()),
      }),
    });
  };
  const data = useDbQuery((db) => ({
    groups: categoryTree(db).filter((g) => !g.archived).length,
    recurring: recurringOverview(db).monthlyTotalMinor,
    currency: getCurrency(db),
    monthStartDay: getMonthStartDay(db),
    activeTrip: getActiveTrip(db)?.name,
    receiptCategory: receiptDefaultCategory(db) ?? '',
    chipGroups: listGroups(db),
  }));
  const version = Constants.expoConfig?.version ?? '1.0';
  const languageName = LANGUAGES.find((l) => l.value === language)?.label ?? language;
  // '' = Uncategorized. Groups only, like the Add sheet's chips.
  const receiptOptions = [
    { value: '', label: t('common.uncategorized'), color: null },
    ...data.chipGroups.map((g) => ({ value: g.id, label: g.name, color: g.color })),
  ];
  const receiptCategoryName =
    receiptOptions.find((o) => o.value === data.receiptCategory)?.label ??
    t('common.uncategorized');

  return (
    <Screen title={t('settings.title')} gap={space.xxl}>
      <SettingsSection label={t('settings.categories')}>
        <SettingsRow
          icon={Tag}
          label={t('settings.manageCategories')}
          value={t('settings.categoryCount', { count: data.groups })}
          onPress={() => router.push('/categories')}
        />
        <SettingsRow
          icon={Repeat}
          label={t('settings.recurring')}
          value={t('settings.perMonthShort', { amount: formatAmount(data.recurring) })}
          onPress={() => router.push('/recurring')}
          divider
        />
        <SettingsRow
          icon={Plane}
          label={t('settings.trips')}
          value={data.activeTrip ?? t('settings.noActiveTrip')}
          onPress={() => router.push('/trips')}
          divider
        />
      </SettingsSection>

      <SettingsSection label={t('settings.preferences')}>
        <SettingsRow
          icon={CircleDollarSign}
          label={t('settings.currency')}
          value={data.currency}
          onPress={() => setPicker('currency')}
        />
        <SettingsRow
          icon={Calendar}
          label={t('settings.monthStartsOn')}
          value={t('settings.day', { day: data.monthStartDay })}
          onPress={() => setPicker('monthStart')}
          divider
        />
        <SettingsRow
          icon={Languages}
          label={t('settings.language')}
          value={languageName}
          onPress={() => setPicker('language')}
          divider
        />
        <SettingsRow
          icon={ReceiptText}
          label={t('settings.receiptCategory')}
          value={receiptCategoryName}
          onPress={() => setPicker('receiptCategory')}
          divider
        />
      </SettingsSection>

      <SettingsSection label={t('settings.data')}>
        <SettingsRow
          icon={FileSpreadsheet}
          label={t('settings.exportToExcel')}
          onPress={() => router.push('/export')}
        />
        <SettingsRow icon={Upload} label={t('settings.backUp')} onPress={backUp} divider />
        <SettingsRow icon={Download} label={t('settings.restore')} onPress={chooseBackup} divider />
      </SettingsSection>

      <Text style={styles.version}>{t('settings.footerPhone', { version })}</Text>

      <OptionSheet
        visible={picker === 'currency'}
        title={t('settings.currency')}
        options={CURRENCIES.map((c) => ({
          value: c.value,
          label: c.label,
          description: t(c.description),
        }))}
        value={data.currency}
        onSelect={(currency) => {
          setSetting(getDb(), 'currency', currency);
          showToast({ message: t('settings.currencySet', { currency }) });
        }}
        onClose={() => setPicker(null)}
      />
      <OptionSheet
        visible={picker === 'monthStart'}
        title={t('settings.monthStartsOn')}
        options={DAYS.map((day) => ({ value: day, label: t('settings.day', { day }) }))}
        value={data.monthStartDay}
        onSelect={(day) => {
          setMonthStartDay(getDb(), day);
          showToast({ message: t('settings.monthStartSet', { ordinal: ordinal(day, locale) }) });
        }}
        onClose={() => setPicker(null)}
      />
      <OptionSheet
        visible={picker === 'language'}
        title={t('settings.language')}
        options={LANGUAGES}
        value={language}
        onSelect={(value) => setLanguage(getDb(), value)}
        onClose={() => setPicker(null)}
      />
      <OptionSheet
        visible={picker === 'receiptCategory'}
        title={t('settings.receiptCategory')}
        options={receiptOptions}
        value={data.receiptCategory}
        onSelect={(id) => setReceiptDefaultCategory(getDb(), id || null)}
        onClose={() => setPicker(null)}
      />
      <ConfirmSheet
        visible={pendingRestore !== null}
        title={t('settings.restoreTitle')}
        message={
          pendingRestore
            ? t('settings.restoreMessage', {
                date: formatDayMonth(pendingRestore.createdAt, locale),
                count: pendingRestore.expenses.length,
              })
            : ''
        }
        confirmLabel={t('settings.replaceAllData')}
        onConfirm={restore}
        onCancel={() => setPendingRestore(null)}
      />
    </Screen>
  );
}

const styles = StyleSheet.create({
  version: { ...type.small, color: colors.textSecondary, alignSelf: 'center' },
});
