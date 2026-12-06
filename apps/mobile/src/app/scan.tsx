// F12/F14: scan the QR code on a fiscal receipt. The first valid receipt is saved at once (offline
// decoding in core) and a success screen shows it: change its category, scan another receipt, edit or
// undo. Anything else shows why and keeps scanning.
// Opened from the home-screen widget (`/scan?quick=1`) the screen offers Open app and Close (leaves the
// app), so a scan takes two touches; opened from inside the app it offers Back to app.
// A receipt the live scan can't read (a misread, or nothing after a few seconds) gets tips and Take a
// photo: a full-resolution still, which reads small or faded codes the ~720p preview frames miss.
import {
  type BarcodeScanningResult,
  CameraView,
  scanFromURLAsync,
  useCameraPermissions,
} from 'expo-camera';
import { router, useLocalSearchParams } from 'expo-router';
import { File } from 'expo-file-system';
import {
  ArrowLeft,
  Camera,
  Check,
  ChevronDown,
  Flashlight,
  FlashlightOff,
  House,
  ScanLine,
  X,
} from 'lucide-react-native';
import { useEffect, useRef, useState } from 'react';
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
import { OptionSheet } from '@/components/OptionSheet';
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

/** How long the camera looks without reading a receipt before it offers tips and Take a photo. */
const HELP_AFTER_MS = 8000;

type ScanError = ReceiptReadError | 'noQrInPhoto' | 'photoFailed';

const errorKey = (error: ScanError) =>
  error === 'noQrInPhoto'
    ? 'receipts.noQrInPhoto'
    : error === 'photoFailed'
      ? 'receipts.photoFailed'
      : (`receipts.error.${error}` as const);

/** The photo is only read, never kept. */
function deletePhoto(uri: string) {
  try {
    new File(uri).delete();
  } catch {
    // Already gone, or a blob URL on the web preview.
  }
}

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
      style={({ pressed }) => [styles.textAction, pressed && styles.pressed]}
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
  const [error, setError] = useState<ScanError | null>(null);
  const [saved, setSaved] = useState<ScanResult | null>(null);
  const [slow, setSlow] = useState(false);
  const [reading, setReading] = useState(false);
  const [picking, setPicking] = useState(false);
  const camera = useRef<CameraView>(null);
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

  // Nothing read after a few seconds: offer help. Starts again with each new scan.
  const scanning = !!permission?.granted && !saved;
  useEffect(() => {
    if (!scanning) return;
    const timer = setTimeout(() => setSlow(true), HELP_AFTER_MS);
    return () => clearTimeout(timer);
  }, [scanning]);

  /** Saves the first readable receipt among `codes`; otherwise returns why none was. */
  const accept = (codes: string[]): ReceiptReadError | null => {
    let firstError: ReceiptReadError | null = null;
    for (const data of codes) {
      if (done.current) return null;
      const result = readFiscalReceipt(data);
      if (result.ok) {
        done.current = true;
        setSaved(addScannedReceipt(getDb(), result.receipt));
        return null;
      }
      firstError ??= result.error;
    }
    return firstError;
  };

  const onScanned = ({ data }: BarcodeScanningResult) => {
    if (done.current) return;
    const why = accept([data]);
    if (why) setError(why);
  };

  /** Try harder: a full-resolution photo, read by the same QR reader. */
  const takePhoto = async () => {
    if (reading || !camera.current) return;
    setReading(true);
    try {
      const photo = await camera.current.takePictureAsync({
        quality: 1,
        skipProcessing: true,
        shutterSound: false,
      });
      const codes = await scanFromURLAsync(photo.uri, ['qr']);
      deletePhoto(photo.uri);
      if (done.current) return;
      const why = accept(codes.map((c) => c.data));
      if (!done.current) setError(why ?? 'noQrInPhoto');
    } catch {
      setError('photoFailed');
    } finally {
      setReading(false);
    }
  };

  /** Back to the camera for the next receipt; the one on screen stays saved. */
  const scanAgain = () => {
    setSaved(null);
    setError(null);
    setSlow(false);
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
    const group = groups.find((g) => g.id === groupId);
    const categoryName = group?.name ?? t('common.uncategorized');
    // Groups only, like the Add sheet's chips; '' = Uncategorized. Changing it also teaches the shop
    // (updateExpense), so its next receipt lands there.
    const categoryOptions = [
      { value: '', label: t('common.uncategorized'), color: null },
      ...groups.map((g) => ({ value: g.id, label: g.name, color: g.color })),
    ];
    const pickGroup = (id: string) => {
      updateExpense(getDb(), expense.id, { categoryId: id || null });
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
      <View style={[styles.root, styles.panel, { paddingTop: insets.top }]}>
        <ScrollView style={styles.savedScroll} contentContainerStyle={styles.savedBody}>
          {'added' in saved ? (
            <View style={styles.header}>
              <View style={styles.badge}>
                <Check size={size.savedBadgeIcon} color={colors.onPrimary} strokeWidth={2.5} />
              </View>
              <Text style={styles.savedLabel} accessibilityRole="alert">
                {t('receipts.added')}
              </Text>
              <View
                style={styles.amountRow}
                accessible
                accessibilityLabel={`${formatAmount(expense.amountMinor)} ${expense.currency}`}
              >
                <Text style={styles.savedAmount} numberOfLines={1} adjustsFontSizeToFit>
                  {formatAmount(expense.amountMinor)}
                </Text>
                <Text style={styles.savedCurrency}>{expense.currency}</Text>
              </View>
              <Text style={styles.savedMeta}>{when}</Text>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={t('receipts.categoryButton', { category: categoryName })}
                onPress={() => setPicking(true)}
                style={({ pressed }) => [styles.categoryButton, pressed && styles.pressed]}
              >
                <GroupDot color={group?.color ?? null} />
                <Text style={styles.categoryLabel} numberOfLines={1}>
                  {categoryName}
                </Text>
                <ChevronDown size={size.iconSmall + 2} color={colors.primaryText} strokeWidth={2} />
              </Pressable>
              {monthLine ? <Text style={styles.monthLine}>{monthLine}</Text> : null}
            </View>
          ) : (
            <Text style={[styles.savedMeta, styles.duplicate]} accessibilityRole="alert">
              {t('receipts.alreadyAdded', { date: when })}
            </Text>
          )}
        </ScrollView>
        <View style={[styles.actions, { paddingBottom: insets.bottom + space.lg }]}>
          <View style={styles.links}>
            <TextAction
              label={'added' in saved ? t('common.edit') : t('receipts.openExisting')}
              onPress={edit}
            />
            {'added' in saved ? <TextAction label={t('common.undo')} onPress={undo} /> : null}
          </View>
          <SecondaryButton icon={ScanLine} label={t('receipts.scanAnother')} onPress={scanAgain} />
          {fromWidget ? (
            <View style={styles.exitRow}>
              <View style={styles.exitButton}>
                <PrimaryButton
                  icon={House}
                  label={t('receipts.openApp')}
                  onPress={() => router.replace('/')}
                />
              </View>
              <View style={styles.exitButton}>
                <PrimaryButton icon={X} label={t('common.close')} onPress={finish} tone="dark" />
              </View>
            </View>
          ) : (
            <PrimaryButton icon={ArrowLeft} label={t('receipts.backToApp')} onPress={close} />
          )}
        </View>
        <OptionSheet
          visible={picking}
          title={t('common.category')}
          options={categoryOptions}
          value={groupId ?? ''}
          onSelect={pickGroup}
          onClose={() => setPicking(false)}
        />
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

  // A misread, a photo that didn't work, or nothing read for a while: offer tips and a photo. (Not for
  // another kind of QR code or a refund: a sharper picture won't change those.)
  const help = slow || error === 'damaged' || error === 'noQrInPhoto' || error === 'photoFailed';

  return (
    <View style={styles.root}>
      <CameraView
        ref={camera}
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
          {reading
            ? t('receipts.reading')
            : error
              ? t(errorKey(error))
              : t(help ? 'receipts.helpHint' : 'receipts.aimHint')}
        </Text>
      </View>
      <View style={[styles.bottom, { paddingBottom: insets.bottom + space.xxl }]}>
        {help ? (
          <PrimaryButton
            icon={Camera}
            label={t('receipts.takePhoto')}
            onPress={() => void takePhoto()}
            disabled={reading}
          />
        ) : null}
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
    gap: space.md,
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
  savedScroll: { flex: 1 },
  savedBody: {
    flexGrow: 1,
    justifyContent: 'center',
    paddingHorizontal: space.screenX,
    paddingVertical: space.xl,
  },
  header: { alignItems: 'center', gap: space.xs },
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
  amountRow: { flexDirection: 'row', alignItems: 'baseline', gap: space.sm },
  savedAmount: { ...type.amountInput, color: colors.text, flexShrink: 1 },
  savedCurrency: { ...type.currency, color: colors.textSecondary },
  savedMeta: { ...type.body, color: colors.textSecondary, textAlign: 'center' },
  duplicate: { color: colors.error },
  categoryButton: {
    minHeight: size.touch,
    maxWidth: '100%',
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.sm,
    marginTop: space.xl,
    paddingHorizontal: space.lg,
    borderRadius: radius.pill,
    borderWidth: 1,
    borderColor: colors.primary,
    backgroundColor: colors.selectedTint,
  },
  categoryLabel: { ...type.body, color: colors.primaryText, flexShrink: 1 },
  pressed: { opacity: opacity.pressed },
  monthLine: { ...type.meta, color: colors.textSecondary, textAlign: 'center' },
  actions: { gap: space.sm, paddingHorizontal: space.screenX },
  links: { flexDirection: 'row', justifyContent: 'center', gap: space.xxl },
  exitRow: { flexDirection: 'row', gap: space.sm },
  exitButton: { flex: 1 },
  textAction: { minHeight: size.touch, justifyContent: 'center', paddingHorizontal: space.md },
  textActionLabel: { ...type.body, color: colors.primaryText },
  permissionTitle: { ...type.title, color: colors.text },
  permissionBody: { ...type.body, color: colors.textSecondary, marginBottom: space.lg },
});
