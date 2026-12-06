// F12/F14: scan the QR code on a fiscal receipt. The first valid receipt is saved at once (offline
// decoding in core) and a success screen shows it: change its category, scan another receipt, edit or
// undo. Anything else shows why and keeps scanning.
// Opened from the home-screen widget (`/scan?quick=1`) the corner button opens the app and × closes it,
// so a scan takes two touches; opened from inside the app both go back to where the user was.
import { type BarcodeScanningResult, CameraView, useCameraPermissions } from 'expo-camera';
import { router, useLocalSearchParams } from 'expo-router';
import {
  ArrowLeft,
  Check,
  Flashlight,
  FlashlightOff,
  House,
  ScanLine,
  X,
} from 'lucide-react-native';
import { useRef, useState } from 'react';
import {
  BackHandler,
  Linking,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  useWindowDimensions,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { IconButton, PrimaryButton, SecondaryButton } from '@/components/Button';
import { GroupDot } from '@/components/GroupDot';
import { getCategory } from '@expense-tracker/core/db/categories';
import { getDb } from '@expense-tracker/core/db/client';
import { addScannedReceipt, type ScanResult } from '@expense-tracker/core/db/receipts';
import {
  deleteExpense,
  getExpense,
  getMonthStartDay,
  listGroups,
  periodTotal,
  updateExpense,
} from '@expense-tracker/core/db/repository';
import { useDbQuery } from '@expense-tracker/core/hooks/useDbQuery';
import { useI18n } from '@expense-tracker/core/i18n';
import {
  formatMonthName,
  formatWhen,
  parseLocalIso,
  periodKeyFor,
  periodRange,
} from '@expense-tracker/core/lib/dates';
import { formatAmount } from '@expense-tracker/core/lib/money';
import { readFiscalReceipt, type ReceiptReadError } from '@expense-tracker/core/receipts/fiscalQr';
import { colors, opacity, radius, size, space, type } from '@expense-tracker/core/theme/tokens';

function close() {
  if (router.canGoBack()) router.back();
  else router.replace('/');
}

/** Quick scan's Done: leave the app on Android (back to the home screen), else go Home. */
function finish() {
  if (Platform.OS === 'android') BackHandler.exitApp();
  else router.replace('/');
}

/** A quiet text button (Edit, Undo) under the main action; 44 pt tall like every tap target. */
function TextAction({ label, onPress }: { label: string; onPress: () => void }) {
  return (
    <Pressable
      accessibilityRole="button"
      onPress={onPress}
      style={({ pressed }) => [styles.textAction, pressed && styles.cellPressed]}
    >
      <Text style={styles.textActionLabel}>{label}</Text>
    </Pressable>
  );
}

export default function ScanScreen() {
  const { t, locale } = useI18n();
  const insets = useSafeAreaInsets();
  const window = useWindowDimensions();
  // Almost the whole screen width, so a receipt's QR code is easy to line up.
  const frameSide = Math.min(
    window.width - 2 * size.scanFrameMargin,
    window.height * size.scanFrameMaxHeight,
  );
  const { quick } = useLocalSearchParams<{ quick?: string }>();
  const fromWidget = quick === '1';
  const [permission, requestPermission] = useCameraPermissions();
  const [torch, setTorch] = useState(false);
  const [error, setError] = useState<ReceiptReadError | null>(null);
  const [saved, setSaved] = useState<ScanResult | null>(null);
  // Stable order (not last-used first), so the grid doesn't reshuffle while the user picks one.
  const groups = useDbQuery(listGroups);
  const savedId = saved && 'added' in saved ? saved.added.id : null;
  // The saved receipt's group and that group's total for the receipt's month (live, so it moves as
  // the user picks another category).
  const summary = useDbQuery((db) => {
    const expense = savedId ? getExpense(db, savedId) : undefined;
    if (!expense) return null;
    const category = expense.categoryId ? getCategory(db, expense.categoryId) : undefined;
    const groupId = category ? (category.parentId ?? category.id) : null;
    const group = groupId ? getCategory(db, groupId) : undefined;
    const monthStartDay = getMonthStartDay(db);
    const key = periodKeyFor(parseLocalIso(expense.spentAt), monthStartDay);
    return {
      expense,
      groupId,
      groupName: group?.name ?? null,
      monthKey: key,
      isThisMonth: key === periodKeyFor(new Date(), monthStartDay),
      monthTotal: groupId ? periodTotal(db, periodRange(key, monthStartDay), groupId) : 0,
    };
  });
  // The camera reports the same code many times a second: act on the first good one only.
  const done = useRef(false);

  const onScanned = ({ data }: BarcodeScanningResult) => {
    if (done.current) return;
    const result = readFiscalReceipt(data);
    if (!result.ok) {
      setError(result.error);
      return;
    }
    done.current = true;
    setSaved(addScannedReceipt(getDb(), result.receipt));
  };

  /** Back to the camera for the next receipt; the one on screen stays saved. */
  const scanAgain = () => {
    setSaved(null);
    setError(null);
    done.current = false;
  };

  /** Undo the quick save and scan again. */
  const undo = () => {
    if (saved && 'added' in saved) deleteExpense(getDb(), saved.added.id);
    scanAgain();
  };

  if (saved) {
    const expense = summary?.expense ?? ('added' in saved ? saved.added : saved.duplicate);
    const when = formatWhen(expense.spentAt, new Date(), { withTime: 'always', locale });
    const edit = () => router.replace({ pathname: '/add', params: { id: expense.id } });
    const groupId = summary?.groupId ?? null;
    // Like the Add sheet: tap a group to file the receipt there, tap it again for Uncategorized.
    // Changing it also teaches the shop (updateExpense), so its next receipt lands there.
    const pickGroup = (id: string) => {
      updateExpense(getDb(), expense.id, { categoryId: id === groupId ? null : id });
    };
    const monthLine =
      summary?.groupName != null
        ? t(summary.isThisMonth ? 'receipts.groupThisMonth' : 'receipts.groupInMonth', {
            category: summary.groupName,
            month: formatMonthName(summary.monthKey, locale),
            amount: formatAmount(summary.monthTotal),
            currency: expense.currency,
          })
        : null;
    return (
      <View style={[styles.root, styles.panel]}>
        <View style={[styles.closeBar, { paddingTop: insets.top + space.sm }]}>
          <Pressable
            accessibilityRole="button"
            onPress={fromWidget ? () => router.replace('/') : close}
            style={({ pressed }) => [styles.openApp, pressed && styles.cellPressed]}
          >
            {fromWidget ? (
              <House size={size.iconSmall + 2} color={colors.primaryText} strokeWidth={1.75} />
            ) : (
              <ArrowLeft size={size.iconSmall + 2} color={colors.primaryText} strokeWidth={1.75} />
            )}
            <Text style={styles.textActionLabel}>
              {t(fromWidget ? 'receipts.openApp' : 'receipts.backToApp')}
            </Text>
          </Pressable>
          <IconButton
            icon={X}
            accessibilityLabel={t('common.close')}
            onPress={fromWidget ? finish : close}
          />
        </View>
        <ScrollView style={styles.savedScroll} contentContainerStyle={styles.savedBody}>
          {'added' in saved ? (
            <>
              <View style={styles.header}>
                <View style={styles.badge}>
                  <Check size={size.savedBadgeIcon} color={colors.onPrimary} strokeWidth={2.5} />
                </View>
                <Text style={styles.savedLabel} accessibilityRole="alert">
                  {t('receipts.added')}
                </Text>
                <Text
                  style={styles.savedAmount}
                  accessibilityLabel={`${formatAmount(expense.amountMinor)} ${expense.currency}`}
                >
                  {formatAmount(expense.amountMinor)}
                  <Text style={styles.savedCurrency}> {expense.currency}</Text>
                </Text>
                <Text style={styles.savedMeta}>{when}</Text>
              </View>
              <Text style={styles.sectionTitle}>{t('common.category')}</Text>
              <View style={styles.grid} accessibilityRole="radiogroup">
                {groups.map((group) => {
                  const selected = group.id === groupId;
                  return (
                    <Pressable
                      key={group.id}
                      accessibilityRole="radio"
                      accessibilityState={{ checked: selected }}
                      accessibilityLabel={group.name}
                      onPress={() => pickGroup(group.id)}
                      style={({ pressed }) => [
                        styles.cell,
                        selected && styles.cellSelected,
                        pressed && styles.cellPressed,
                      ]}
                    >
                      <GroupDot color={group.color} />
                      <Text
                        style={[styles.cellLabel, selected && styles.cellLabelSelected]}
                        numberOfLines={1}
                      >
                        {group.name}
                      </Text>
                    </Pressable>
                  );
                })}
              </View>
              {monthLine ? <Text style={styles.monthLine}>{monthLine}</Text> : null}
            </>
          ) : (
            <Text style={[styles.savedMeta, styles.duplicate]} accessibilityRole="alert">
              {t('receipts.alreadyAdded', { date: when })}
            </Text>
          )}
        </ScrollView>
        <View style={[styles.actions, { paddingBottom: insets.bottom + space.lg }]}>
          <PrimaryButton icon={ScanLine} label={t('receipts.scanAnother')} onPress={scanAgain} />
          <View style={styles.links}>
            <TextAction
              label={'added' in saved ? t('common.edit') : t('receipts.openExisting')}
              onPress={edit}
            />
            {'added' in saved ? <TextAction label={t('common.undo')} onPress={undo} /> : null}
          </View>
        </View>
      </View>
    );
  }

  // White on the camera picture, dark on the permission screen.
  const topBar = (color: string) => (
    <View style={[styles.topBar, { paddingTop: insets.top + space.sm }]}>
      <IconButton icon={X} accessibilityLabel={t('common.close')} onPress={close} color={color} />
      {permission?.granted ? (
        <IconButton
          icon={torch ? FlashlightOff : Flashlight}
          accessibilityLabel={t(torch ? 'receipts.torchOff' : 'receipts.torchOn')}
          onPress={() => setTorch(!torch)}
          color={color}
        />
      ) : null}
    </View>
  );

  if (!permission) return <View style={styles.root} />;

  if (!permission.granted) {
    return (
      <View style={[styles.root, { backgroundColor: colors.surface }]}>
        {topBar(colors.text)}
        <View style={[styles.permission, { paddingBottom: insets.bottom + space.xxl }]}>
          <Text style={styles.permissionTitle}>{t('receipts.permissionTitle')}</Text>
          <Text style={styles.permissionBody}>{t('receipts.permissionBody')}</Text>
          {permission.canAskAgain ? (
            <PrimaryButton
              label={t('receipts.allowCamera')}
              onPress={() => void requestPermission()}
            />
          ) : (
            <PrimaryButton
              label={t('receipts.openSettings')}
              onPress={() => void Linking.openSettings()}
            />
          )}
          <SecondaryButton
            label={t('receipts.enterManually')}
            onPress={() => router.replace('/add')}
          />
        </View>
      </View>
    );
  }

  return (
    <View style={styles.root}>
      <CameraView
        style={StyleSheet.absoluteFill}
        facing="back"
        enableTorch={torch}
        barcodeScannerSettings={{ barcodeTypes: ['qr'] }}
        onBarcodeScanned={onScanned}
      />
      {topBar(colors.onCamera)}
      <View style={styles.middle} pointerEvents="none">
        <View testID="scan-frame" style={[styles.frame, { width: frameSide, height: frameSide }]} />
        <Text style={styles.hint} accessibilityLiveRegion="polite">
          {error ? t(`receipts.error.${error}`) : t('receipts.aimHint')}
        </Text>
      </View>
      <View style={[styles.bottom, { paddingBottom: insets.bottom + space.xxl }]}>
        <SecondaryButton
          label={t('receipts.enterManually')}
          onPress={() => router.replace('/add')}
        />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.text },
  topBar: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    zIndex: 1,
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingHorizontal: space.lg,
  },
  middle: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: space.xl },
  frame: {
    borderRadius: radius.card,
    borderWidth: size.scanFrameBorder,
    borderColor: colors.onCamera,
  },
  hint: {
    ...type.body,
    color: colors.onCamera,
    textAlign: 'center',
    paddingHorizontal: space.xxl,
    paddingVertical: space.sm,
    borderRadius: radius.pill,
    backgroundColor: colors.cameraScrim,
    overflow: 'hidden',
  },
  bottom: {
    paddingHorizontal: space.screenX,
    backgroundColor: colors.surface,
    paddingTop: space.lg,
  },
  permission: {
    flex: 1,
    justifyContent: 'flex-end',
    gap: space.md,
    paddingHorizontal: space.screenX,
    backgroundColor: colors.surface,
    paddingTop: space.xxl,
  },
  panel: { backgroundColor: colors.surface },
  closeBar: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: space.lg,
  },
  openApp: {
    minHeight: size.touch,
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.xs,
    paddingHorizontal: space.sm,
  },
  savedScroll: { flex: 1 },
  savedBody: {
    flexGrow: 1,
    paddingHorizontal: space.screenX,
    paddingBottom: space.xl,
    gap: space.md,
  },
  header: { alignItems: 'center', gap: space.xs, marginBottom: space.lg },
  badge: {
    width: size.savedBadge,
    height: size.savedBadge,
    borderRadius: radius.pill,
    backgroundColor: colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: space.sm,
  },
  savedLabel: { ...type.body, color: colors.textSecondary },
  savedAmount: { ...type.kpi, color: colors.text },
  savedCurrency: { ...type.body, color: colors.textSecondary },
  savedMeta: { ...type.body, color: colors.textSecondary, textAlign: 'center' },
  duplicate: { color: colors.error, marginTop: space.xxl },
  sectionTitle: { ...type.label, color: colors.textSecondary },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: space.sm },
  cell: {
    flexGrow: 1,
    flexBasis: '40%',
    minHeight: size.touch,
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.sm,
    paddingHorizontal: space.md,
    borderRadius: radius.button,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surface,
  },
  cellSelected: { backgroundColor: colors.selectedTint, borderColor: colors.primary },
  cellPressed: { opacity: opacity.pressed },
  cellLabel: { ...type.body, color: colors.text, flexShrink: 1 },
  cellLabelSelected: { color: colors.primaryText, fontFamily: type.button.fontFamily },
  monthLine: { ...type.meta, color: colors.textSecondary, textAlign: 'center' },
  actions: { gap: space.xs, paddingHorizontal: space.screenX, paddingTop: space.md },
  links: { flexDirection: 'row', justifyContent: 'center', gap: space.xxl },
  textAction: { minHeight: size.touch, justifyContent: 'center', paddingHorizontal: space.md },
  textActionLabel: { ...type.body, color: colors.primaryText },
  permissionTitle: { ...type.title, color: colors.text },
  permissionBody: { ...type.body, color: colors.textSecondary, marginBottom: space.lg },
});
