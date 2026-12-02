// F13 Support the app (the ♥ on Home): the author's NBS IPS QR code for a donation, and the same
// payment as text for someone on this phone, who can't scan their own screen.
import { router } from 'expo-router';
import { Image, StyleSheet, Text, View } from 'react-native';

import { Sheet } from '@/components/Sheet';
import { useI18n } from '@expense-tracker/core/i18n';
import { formatAmount } from '@expense-tracker/core/lib/money';
import { parseIps, SUPPORT_IPS } from '@expense-tracker/core/support/ips';
import { colors, radius, size, space, type } from '@expense-tracker/core/theme/tokens';

const payment = parseIps(SUPPORT_IPS)!;
const qr = require('../../assets/images/support-qr.png');

function close() {
  if (router.canGoBack()) router.back();
  else router.replace('/');
}

export default function SupportScreen() {
  const { t } = useI18n();
  const amount = payment.amountMinor === null ? '' : formatAmount(payment.amountMinor);
  const rows = [
    [t('support.account'), payment.account],
    [t('support.recipient'), payment.recipient],
    [t('support.amount'), `${amount} ${payment.currency}`],
  ];
  return (
    <Sheet title={t('support.title')} onClose={close}>
      <View style={styles.content}>
        <Text style={styles.body}>{t('support.body', { amount, currency: payment.currency })}</Text>
        <Image
          source={qr}
          style={styles.qr}
          accessible
          accessibilityRole="image"
          accessibilityLabel={t('support.qrLabel', { amount, currency: payment.currency })}
        />
        <Text style={styles.hint}>{t('support.samePhone')}</Text>
        <View style={styles.card}>
          {rows.map(([label, value]) => (
            <View key={label} style={styles.row}>
              <Text style={styles.label}>{label}</Text>
              <Text style={styles.value} selectable>
                {value}
              </Text>
            </View>
          ))}
        </View>
        <Text style={styles.thanks}>{t('support.thanks')}</Text>
      </View>
    </Sheet>
  );
}

const styles = StyleSheet.create({
  content: { gap: space.lg, paddingBottom: space.lg },
  body: { ...type.body, color: colors.textSecondary },
  qr: {
    alignSelf: 'center',
    width: size.supportQr,
    height: size.supportQr,
    borderRadius: radius.input,
  },
  hint: { ...type.meta, color: colors.textSecondary },
  card: {
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.card,
    paddingHorizontal: space.lg,
  },
  row: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: space.md,
    paddingVertical: space.md,
  },
  label: { ...type.meta, color: colors.textSecondary },
  value: { ...type.body, color: colors.text, flexShrink: 1, textAlign: 'right' },
  thanks: { ...type.body, color: colors.primaryText, textAlign: 'center' },
});
