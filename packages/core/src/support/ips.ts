// F13 Support: the NBS IPS QR code (Serbian instant payments) for donating to the app's author. Both
// apps show the QR image (assets) and, for someone on the same phone who can't scan it, the account
// and amount as text, read from the same payment text so the two never disagree.

/** The text inside the support QR image (support-qr.png in each app): 200 RSD to the author. */
export const SUPPORT_IPS = 'K:PR|V:01|C:1|R:160540010150051524|N:Dusan Nikolic|I:RSD200,00|SF:189';

export type IpsPayment = {
  /** 18 digits as banks print it: 160-5400101500515-24. */
  account: string;
  recipient: string;
  currency: string;
  /** Minor units (para); null when the payer enters the amount. */
  amountMinor: number | null;
};

/** Reads an NBS IPS "PR" (payment request) text, or null when it isn't one. */
export function parseIps(text: string): IpsPayment | null {
  const fields = new Map(
    text.split('|').map((part) => {
      const colon = part.indexOf(':');
      return [part.slice(0, colon), part.slice(colon + 1)] as const;
    }),
  );
  const account = fields.get('R') ?? '';
  const recipient = fields.get('N');
  if (fields.get('K') !== 'PR' || !/^\d{18}$/.test(account) || !recipient) return null;
  const amount = /^([A-Z]{3})(\d+),(\d{2})$/.exec(fields.get('I') ?? '');
  return {
    account: `${account.slice(0, 3)}-${account.slice(3, 16)}-${account.slice(16)}`,
    recipient,
    currency: amount?.[1] ?? 'RSD',
    amountMinor: amount ? Number(amount[2]) * 100 + Number(amount[3]) : null,
  };
}
