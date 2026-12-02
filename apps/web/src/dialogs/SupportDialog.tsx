// F13 Support the app (the ♥ on Overview): the author's NBS IPS QR code for a donation, and the same
// payment as text for someone on the phone the page is open on.
import { useI18n } from '@expense-tracker/core/i18n';
import { formatAmount } from '@expense-tracker/core/lib/money';
import { parseIps, SUPPORT_IPS } from '@expense-tracker/core/support/ips';

import qrUrl from '@/assets/support-qr.png';
import { Dialog } from '@/components/Dialog';

const payment = parseIps(SUPPORT_IPS)!;

export function SupportDialog({ onClose }: { onClose: () => void }) {
  const { t } = useI18n();
  const amount = payment.amountMinor === null ? '' : formatAmount(payment.amountMinor);
  const rows = [
    [t('support.account'), payment.account],
    [t('support.recipient'), payment.recipient],
    [t('support.amount'), `${amount} ${payment.currency}`],
  ];
  return (
    <Dialog title={t('support.title')} onClose={onClose}>
      <p className="t-body muted support-text">
        {t('support.body', { amount, currency: payment.currency })}
      </p>
      <img
        className="support-qr"
        src={qrUrl}
        alt={t('support.qrLabel', { amount, currency: payment.currency })}
      />
      <p className="t-meta muted support-text">{t('support.samePhone')}</p>
      <dl className="support-rows card">
        {rows.map(([label, value]) => (
          <div key={label} className="support-row">
            <dt className="t-meta muted">{label}</dt>
            <dd className="t-body">{value}</dd>
          </div>
        ))}
      </dl>
      <p className="t-body support-thanks">{t('support.thanks')}</p>
    </Dialog>
  );
}
