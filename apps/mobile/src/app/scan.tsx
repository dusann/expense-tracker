// F12: scan the QR code on a fiscal receipt. The first valid receipt opens the Add sheet with the
// total and date filled in; anything else shows why and keeps scanning. Decoding is offline (core).
// F14: the home-screen widget opens `/scan?quick=1`, which saves the receipt at once and shows a
// Saved panel: Done closes the app, so a scan takes two touches (the widget, then Done).
import { type BarcodeScanningResult, CameraView, useCameraPermissions } from 'expo-camera';
import { router, useLocalSearchParams } from 'expo-router';
import { Check, Flashlight, FlashlightOff, X } from 'lucide-react-native';
import { useRef, useState } from 'react';
import {
  BackHandler,
  Linking,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  useWindowDimensions,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { IconButton, PrimaryButton, SecondaryButton } from '@/components/Button';
import { CategoryChip } from '@/components/CategoryChip';
import { getCategory } from '@expense-tracker/core/db/categories';
import { getDb } from '@expense-tracker/core/db/client';
import { addScannedReceipt, type ScanResult } from '@expense-tracker/core/db/receipts';
import { deleteExpense, listGroups, updateExpense } from '@expense-tracker/core/db/repository';
import { useDbQuery } from '@expense-tracker/core/hooks/useDbQuery';
import { useI18n } from '@expense-tracker/core/i18n';
import { formatWhen } from '@expense-tracker/core/lib/dates';
import { formatAmount } from '@expense-tracker/core/lib/money';
import { readFiscalReceipt, type ReceiptReadError } from '@expense-tracker/core/receipts/fiscalQr';
import { colors, radius, size, space, type } from '@expense-tracker/core/theme/tokens';

function close() {
  if (router.canGoBack()) router.back();
  else router.replace('/');
}

/** Quick scan's Done: leave the app on Android (back to the home screen), else go Home. */
function finish() {
  if (Platform.OS === 'android') BackHandler.exitApp();
  else router.replace('/');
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
  const [permission, requestPermission] = useCameraPermissions();
  const [torch, setTorch] = useState(false);
  const [error, setError] = useState<ReceiptReadError | null>(null);
  const [saved, setSaved] = useState<ScanResult | null>(null);
  // Stable order (not last-used first), so chips don't jump while the user picks one.
  const groups = useDbQuery(listGroups);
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
    if (quick === '1') {
      setSaved(addScannedReceipt(getDb(), result.receipt));
      return;
    }
    const { amountMinor, spentAt, receiptRef, shopId } = result.receipt;
    router.replace({
      pathname: '/add',
      params: { amount: String(amountMinor), spentAt, receiptRef, shopId },
    });
  };

  /** Undo the quick save and scan again. */
  const undo = () => {
    if (saved && 'added' in saved) deleteExpense(getDb(), saved.added.id);
    setSaved(null);
    setError(null);
    done.current = false;
  };

  if (saved) {
    const expense = 'added' in saved ? saved.added : saved.duplicate;
    const when = formatWhen(expense.spentAt, new Date(), { withTime: 'always', locale });
    const edit = () => router.replace({ pathname: '/add', params: { id: expense.id } });
    const category = expense.categoryId ? getCategory(getDb(), expense.categoryId) : undefined;
    const groupId = category ? (category.parentId ?? category.id) : null;
    // Like the Add sheet: tap a group to file the receipt there, tap it again for Uncategorized.
    // Changing it also teaches the shop (updateExpense), so its next receipt lands there.
    const pickGroup = (id: string) => {
      const categoryId = id === groupId ? null : id;
      setSaved({ added: updateExpense(getDb(), expense.id, { categoryId }) });
    };
    return (
      <View style={[styles.root, styles.panel]}>
        <View style={[styles.topBar, { paddingTop: insets.top + space.sm }]}>
          <IconButton icon={X} accessibilityLabel={t('common.close')} onPress={finish} />
        </View>
        <ScrollView
          style={styles.savedScroll}
          contentContainerStyle={[styles.savedBody, { paddingTop: insets.top + space.safeTop }]}
        >
          {'added' in saved ? (
            <>
              <View style={styles.badge}>
                <Check size={size.savedBadgeIcon} color={colors.onPrimary} strokeWidth={2.5} />
              </View>
              <Text style={styles.savedTitle} accessibilityRole="alert">
                {t('expense.saved', {
                  amount: formatAmount(expense.amountMinor),
                  currency: expense.currency,
                })}
              </Text>
              <Text style={styles.savedMeta}>{when}</Text>
              <View style={styles.categories}>
                <Text style={styles.sectionLabel}>{t('common.category')}</Text>
                <View style={styles.chips}>
                  {groups.map((group) => (
                    <CategoryChip
                      key={group.id}
                      label={group.name}
                      color={group.color}
                      selected={group.id === groupId}
                      onPress={() => pickGroup(group.id)}
                    />
                  ))}
                </View>
              </View>
            </>
          ) : (
            <Text style={[styles.savedMeta, styles.duplicate]} accessibilityRole="alert">
              {t('receipts.alreadyAdded', { date: when })}
            </Text>
          )}
        </ScrollView>
        <View style={[styles.actions, { paddingBottom: insets.bottom + space.xxl }]}>
          <PrimaryButton label={t('receipts.done')} onPress={finish} />
          {'added' in saved ? (
            <View style={styles.actionRow}>
              <View style={styles.action}>
                <SecondaryButton label={t('common.edit')} onPress={edit} />
              </View>
              <View style={styles.action}>
                <SecondaryButton label={t('common.undo')} onPress={undo} />
              </View>
            </View>
          ) : (
            <SecondaryButton label={t('receipts.openExisting')} onPress={edit} />
          )}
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
  savedScroll: { flex: 1 },
  savedBody: {
    flexGrow: 1,
    paddingBottom: space.xl,
    alignItems: 'center',
    justifyContent: 'center',
    gap: space.md,
    paddingHorizontal: space.screenX,
  },
  badge: {
    width: size.savedBadge,
    height: size.savedBadge,
    borderRadius: radius.pill,
    backgroundColor: colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: space.sm,
  },
  savedTitle: { ...type.title, color: colors.text, textAlign: 'center' },
  savedMeta: { ...type.body, color: colors.textSecondary, textAlign: 'center' },
  duplicate: { color: colors.error },
  categories: { alignSelf: 'stretch', gap: space.md, marginTop: space.xl },
  sectionLabel: { ...type.label, color: colors.textSecondary, textAlign: 'center' },
  chips: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center', gap: space.sm },
  actions: { gap: space.md, paddingHorizontal: space.screenX },
  actionRow: { flexDirection: 'row', gap: space.md },
  action: { flex: 1 },
  permissionTitle: { ...type.title, color: colors.text },
  permissionBody: { ...type.body, color: colors.textSecondary, marginBottom: space.lg },
});
