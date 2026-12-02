// F12: scan the QR code on a fiscal receipt. The first valid receipt opens the Add sheet with the
// total and date filled in; anything else shows why and keeps scanning. Decoding is offline (core).
import { type BarcodeScanningResult, CameraView, useCameraPermissions } from 'expo-camera';
import { router } from 'expo-router';
import { Flashlight, FlashlightOff, X } from 'lucide-react-native';
import { useRef, useState } from 'react';
import { Linking, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { IconButton, PrimaryButton, SecondaryButton } from '@/components/Button';
import { useI18n } from '@expense-tracker/core/i18n';
import { readFiscalReceipt, type ReceiptReadError } from '@expense-tracker/core/receipts/fiscalQr';
import { colors, radius, size, space, type } from '@expense-tracker/core/theme/tokens';

function close() {
  if (router.canGoBack()) router.back();
  else router.replace('/');
}

export default function ScanScreen() {
  const { t } = useI18n();
  const insets = useSafeAreaInsets();
  const [permission, requestPermission] = useCameraPermissions();
  const [torch, setTorch] = useState(false);
  const [error, setError] = useState<ReceiptReadError | null>(null);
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
    const { amountMinor, spentAt, receiptRef, shopId } = result.receipt;
    router.replace({
      pathname: '/add',
      params: { amount: String(amountMinor), spentAt, receiptRef, shopId },
    });
  };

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
        <View style={styles.frame} />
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
    width: size.scanFrame,
    height: size.scanFrame,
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
  permissionTitle: { ...type.title, color: colors.text },
  permissionBody: { ...type.body, color: colors.textSecondary, marginBottom: space.lg },
});
