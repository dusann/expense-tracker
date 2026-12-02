// F6 Export to Excel (07-export-excel.png): pick a period, then build the workbook and share it
// (download on web). "Custom range" shows two date fields, which the mockup doesn't detail.
import { router } from 'expo-router';
import { FileText, Upload } from 'lucide-react-native';
import { useState } from 'react';
import { Platform, ScrollView, StyleSheet, Text, View } from 'react-native';

import { PrimaryButton } from '@/components/Button';
import { DateField } from '@/components/DateField';
import { RadioCard } from '@/components/RadioCard';
import { Sheet } from '@/components/Sheet';
import { firstExpenseDay } from '@expense-tracker/core/db/export';
import { getMonthStartDay } from '@expense-tracker/core/db/repository';
import { exportWorkbook } from '@/export/exportWorkbook';
import { type ExportPeriod, resolveExport } from '@expense-tracker/core/export/period';
import { useDbQuery } from '@expense-tracker/core/hooks/useDbQuery';
import { type MessageKey, useI18n } from '@expense-tracker/core/i18n';
import { periodKeyFor, periodRange, toLocalIso } from '@expense-tracker/core/lib/dates';
import { useUiStore } from '@expense-tracker/core/store/ui';
import { colors, radius, size, space, type } from '@expense-tracker/core/theme/tokens';

type Kind = ExportPeriod['kind'];

/** Sheet names are the workbook's own, so they read the same as in the file. */
const INCLUDES: [MessageKey, MessageKey][] = [
  ['exporting.sheet.summary', 'exporting.includesSummary'],
  ['exporting.sheet.monthly', 'exporting.includesMonthly'],
  ['exporting.sheet.entries', 'exporting.includesEntries'],
];

function close() {
  if (router.canGoBack()) router.back();
  else router.replace('/settings');
}

export default function ExportScreen() {
  const { t, language, locale } = useI18n();
  const showToast = useUiStore((s) => s.showToast);
  const [now] = useState(() => new Date());
  const data = useDbQuery((db) => ({
    monthStartDay: getMonthStartDay(db),
    firstDay: firstExpenseDay(db),
  }));
  const today = toLocalIso(now).slice(0, 10);
  const [kind, setKind] = useState<Kind>('month');
  const [from, setFrom] = useState(() => {
    const key = periodKeyFor(now, data.monthStartDay);
    return periodRange(key, data.monthStartDay).start.slice(0, 10);
  });
  const [to, setTo] = useState(today);
  const [busy, setBusy] = useState(false);

  const period: ExportPeriod = kind === 'range' ? { kind, from, to } : { kind };
  const month = resolveExport({ kind: 'month' }, data.monthStartDay, now, data.firstDay, locale);
  const selected = resolveExport(period, data.monthStartDay, now, data.firstDay, locale);

  const run = async () => {
    setBusy(true);
    try {
      const fileName = await exportWorkbook(period, now, language);
      close();
      showToast({
        message: t(Platform.OS === 'web' ? 'exporting.downloaded' : 'exporting.exported', {
          fileName,
        }),
      });
    } catch (error) {
      showToast({
        message: t('exporting.failed', {
          error: error instanceof Error ? error.message : String(error),
        }),
      });
    } finally {
      setBusy(false);
    }
  };

  return (
    <Sheet title={t('exporting.title')} onClose={close}>
      <ScrollView
        style={styles.scroll}
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.periods} accessibilityRole="radiogroup">
          <Text style={styles.sectionLabel}>{t('exporting.period')}</Text>
          <RadioCard
            title={t('common.thisMonth')}
            subtitle={month.label}
            selected={kind === 'month'}
            onPress={() => setKind('month')}
          />
          <RadioCard
            title={t('exporting.customRange')}
            subtitle={t('exporting.customRangeHint')}
            selected={kind === 'range'}
            onPress={() => setKind('range')}
          >
            <View style={styles.dateField}>
              <DateField
                label={t('exporting.from')}
                mode="date"
                value={`${from}T00:00:00`}
                onChange={(v) => setFrom(v.slice(0, 10))}
                now={now}
              />
            </View>
            <View style={styles.dateField}>
              <DateField
                label={t('exporting.to')}
                mode="date"
                value={`${to}T00:00:00`}
                onChange={(v) => setTo(v.slice(0, 10))}
                now={now}
              />
            </View>
          </RadioCard>
          <RadioCard
            title={t('common.allTime')}
            subtitle={t('exporting.allTimeHint')}
            selected={kind === 'all'}
            onPress={() => setKind('all')}
          />
        </View>

        <View style={styles.includes}>
          <Text style={styles.sectionLabel}>{t('exporting.includes')}</Text>
          {INCLUDES.map(([name, description]) => (
            <View key={name} style={styles.includeRow}>
              <Text style={styles.includeName}>{t(name)}</Text>
              <Text style={styles.includeText}>{t(description)}</Text>
            </View>
          ))}
        </View>

        <View
          style={styles.fileRow}
          accessible
          accessibilityLabel={t('exporting.fileNameLabel', { fileName: selected.fileName })}
        >
          <FileText size={size.iconSmall} color={colors.textSecondary} strokeWidth={1.5} />
          <Text style={styles.fileName}>{selected.fileName}</Text>
        </View>

        <PrimaryButton
          label={t(
            busy
              ? 'exporting.exporting'
              : Platform.OS === 'web'
                ? 'exporting.exportAndDownload'
                : 'exporting.exportAndShare',
          )}
          icon={Upload}
          onPress={run}
          disabled={busy}
        />
      </ScrollView>
    </Sheet>
  );
}

const styles = StyleSheet.create({
  scroll: { flexGrow: 0, marginHorizontal: -space.screenX },
  content: { gap: space.xl, paddingHorizontal: space.screenX },
  periods: { gap: space.sm },
  sectionLabel: { ...type.label, color: colors.textSecondary, marginBottom: space.xs },
  dateField: { flex: 1 },
  includes: {
    gap: space.md,
    padding: space.lg,
    borderRadius: radius.card,
    backgroundColor: colors.bg,
  },
  includeRow: { flexDirection: 'row', gap: 10 },
  includeName: {
    ...type.body,
    fontFamily: type.rowTitleStrong.fontFamily,
    color: colors.text,
    width: 72,
  },
  includeText: {
    ...type.body,
    fontFamily: type.meta.fontFamily,
    color: colors.textSecondary,
    flex: 1,
  },
  fileRow: { flexDirection: 'row', alignItems: 'center', gap: space.sm },
  fileName: { ...type.smallNumber, color: colors.textSecondary },
});
