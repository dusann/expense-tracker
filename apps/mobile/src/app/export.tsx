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
import { periodKeyFor, periodRange, toLocalIso } from '@expense-tracker/core/lib/dates';
import { useUiStore } from '@expense-tracker/core/store/ui';
import { colors, radius, size, space, type } from '@expense-tracker/core/theme/tokens';

type Kind = ExportPeriod['kind'];

const INCLUDES = [
  ['Summary', 'Totals and share by category'],
  ['Monthly', 'Months × categories, with totals'],
  ['Entries', 'Every expense, ready to filter'],
] as const;

function close() {
  if (router.canGoBack()) router.back();
  else router.replace('/settings');
}

export default function ExportScreen() {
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
  const month = resolveExport({ kind: 'month' }, data.monthStartDay, now, data.firstDay);
  const selected = resolveExport(period, data.monthStartDay, now, data.firstDay);

  const run = async () => {
    setBusy(true);
    try {
      const fileName = await exportWorkbook(period, now);
      close();
      showToast({
        message: Platform.OS === 'web' ? `Downloaded ${fileName}` : `Exported ${fileName}`,
      });
    } catch (error) {
      showToast({
        message: `Export failed: ${error instanceof Error ? error.message : String(error)}`,
      });
    } finally {
      setBusy(false);
    }
  };

  return (
    <Sheet title="Export to Excel" onClose={close}>
      <ScrollView
        style={styles.scroll}
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.periods} accessibilityRole="radiogroup">
          <Text style={styles.sectionLabel}>Period</Text>
          <RadioCard
            title="This month"
            subtitle={month.label}
            selected={kind === 'month'}
            onPress={() => setKind('month')}
          />
          <RadioCard
            title="Custom range"
            subtitle="Pick a start and end date"
            selected={kind === 'range'}
            onPress={() => setKind('range')}
          >
            <View style={styles.dateField}>
              <DateField
                label="From"
                mode="date"
                value={`${from}T00:00:00`}
                onChange={(v) => setFrom(v.slice(0, 10))}
                now={now}
              />
            </View>
            <View style={styles.dateField}>
              <DateField
                label="To"
                mode="date"
                value={`${to}T00:00:00`}
                onChange={(v) => setTo(v.slice(0, 10))}
                now={now}
              />
            </View>
          </RadioCard>
          <RadioCard
            title="All time"
            subtitle="Every entry you have saved"
            selected={kind === 'all'}
            onPress={() => setKind('all')}
          />
        </View>

        <View style={styles.includes}>
          <Text style={styles.sectionLabel}>The workbook includes</Text>
          {INCLUDES.map(([name, description]) => (
            <View key={name} style={styles.includeRow}>
              <Text style={styles.includeName}>{name}</Text>
              <Text style={styles.includeText}>{description}</Text>
            </View>
          ))}
        </View>

        <View
          style={styles.fileRow}
          accessible
          accessibilityLabel={`File name ${selected.fileName}`}
        >
          <FileText size={size.iconSmall} color={colors.textSecondary} strokeWidth={1.5} />
          <Text style={styles.fileName}>{selected.fileName}</Text>
        </View>

        <PrimaryButton
          label={
            busy ? 'Exporting…' : Platform.OS === 'web' ? 'Export and download' : 'Export and share'
          }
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
