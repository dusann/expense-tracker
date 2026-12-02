import { md5 } from '../../lib/md5';
import { readFiscalReceipt } from '../fiscalQr';

const hex = (bytes: Uint8Array) => [...bytes].map((b) => b.toString(16).padStart(2, '0')).join('');
const bytesOf = (text: string) => Uint8Array.from(text, (c) => c.charCodeAt(0));

function base64(bytes: Uint8Array, urlSafe: boolean): string {
  const alphabet = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/';
  let out = '';
  for (let i = 0; i < bytes.length; i += 3) {
    const n = (bytes[i]! << 16) | ((bytes[i + 1] ?? 0) << 8) | (bytes[i + 2] ?? 0);
    const chars = [18, 12, 6, 0].map((shift) => alphabet[(n >> shift) & 63]!);
    const kept = Math.min(4, Math.ceil(((bytes.length - i) * 4) / 3));
    out += chars.slice(0, kept).join('') + '='.repeat(4 - kept);
  }
  return urlSafe ? out.replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '') : out;
}

/** Builds a verification URL in the receipt QR layout (test-only encoder). */
function receiptUrl({
  total = 1234_5600, // 1/10000 RSD → 1.234,56 RSD
  issued = new Date(2026, 11, 2, 14, 32, 5),
  requestedBy = 'ABCD1234',
  signedBy = 'WXYZ9876',
  totalCounter = 4711,
  invoiceType = 0,
  transactionType = 0,
  buyerId = '',
  encrypted = 256,
  corrupt = false,
  urlSafe = false,
  encode = true,
}: Partial<{
  total: number;
  issued: Date;
  requestedBy: string;
  signedBy: string;
  totalCounter: number;
  invoiceType: number;
  transactionType: number;
  buyerId: string;
  encrypted: number;
  corrupt: boolean;
  urlSafe: boolean;
  encode: boolean;
}> = {}): string {
  const body = new Uint8Array(44 + buyerId.length + encrypted + 256);
  const view = new DataView(body.buffer);
  body[0] = 3;
  body.set(bytesOf(requestedBy), 1);
  body.set(bytesOf(signedBy), 9);
  view.setUint32(17, totalCounter, true);
  view.setUint32(21, 12, true);
  view.setUint32(25, total % 2 ** 32, true);
  view.setUint32(29, Math.floor(total / 2 ** 32), true);
  const ms = issued.getTime();
  view.setUint32(33, Math.floor(ms / 2 ** 32), false);
  view.setUint32(37, ms % 2 ** 32, false);
  body[41] = invoiceType;
  body[42] = transactionType;
  body[43] = buyerId.length;
  body.set(bytesOf(buyerId), 44);
  for (let i = 44 + buyerId.length; i < body.length; i++) body[i] = (i * 31) & 0xff;
  const bytes = new Uint8Array(body.length + 16);
  bytes.set(body);
  bytes.set(md5(body), body.length);
  if (corrupt) bytes[30] = bytes[30]! ^ 0xff;
  let vl = base64(bytes, urlSafe);
  if (encode) vl = encodeURIComponent(vl);
  return `https://suf.purs.gov.rs/v/?vl=${vl}`;
}

describe('md5', () => {
  it('matches known digests', () => {
    expect(hex(md5(new Uint8Array()))).toBe('d41d8cd98f00b204e9800998ecf8427e');
    expect(hex(md5(bytesOf('abc')))).toBe('900150983cd24fb0d6963f7d28e17f72');
    expect(hex(md5(bytesOf('a'.repeat(1000))))).toBe('cabe45dcc9ae5b66ba86600cca6b8ba8');
  });
});

describe('readFiscalReceipt', () => {
  it('reads the total, date, receipt reference and shop', () => {
    expect(readFiscalReceipt(receiptUrl())).toEqual({
      ok: true,
      receipt: {
        amountMinor: 123456,
        spentAt: '2026-12-02T14:32:05',
        receiptRef: 'ABCD1234-WXYZ9876-4711',
        shopId: 'ABCD1234',
      },
    });
  });

  it('rounds to para and handles large totals', () => {
    const read = (total: number) => {
      const result = readFiscalReceipt(receiptUrl({ total }));
      return result.ok ? result.receipt.amountMinor : result.error;
    };
    expect(read(150)).toBe(2); // 0,015 RSD → 2 para
    expect(read(1_250_000_000_0000)).toBe(125_000_000_000);
  });

  it('accepts buyer ids, the long variant, URL-safe and unencoded base64', () => {
    for (const url of [
      receiptUrl({ buyerId: '10:123456789' }),
      receiptUrl({ encrypted: 512 }),
      receiptUrl({ urlSafe: true }),
      receiptUrl({ encode: false }),
      receiptUrl({ encode: false }).replace(/\+/g, ' '),
      `  ${receiptUrl()}\n`,
    ]) {
      expect(readFiscalReceipt(url)).toMatchObject({ ok: true, receipt: { amountMinor: 123456 } });
    }
  });

  it('accepts advance receipts and refuses refunds and non-purchases', () => {
    expect(readFiscalReceipt(receiptUrl({ invoiceType: 4 })).ok).toBe(true);
    expect(readFiscalReceipt(receiptUrl({ transactionType: 1 }))).toEqual({
      ok: false,
      error: 'refund',
    });
    for (const invoiceType of [1, 2, 3]) {
      expect(readFiscalReceipt(receiptUrl({ invoiceType }))).toEqual({
        ok: false,
        error: 'notSale',
      });
    }
  });

  it('says when a QR is not a receipt or was misread', () => {
    for (const text of ['hello', 'https://example.com/?vl=abc', 'https://suf.purs.gov.rs/v/?x=1']) {
      expect(readFiscalReceipt(text)).toEqual({ ok: false, error: 'notFiscalQr' });
    }
    expect(readFiscalReceipt(receiptUrl({ corrupt: true }))).toEqual({
      ok: false,
      error: 'damaged',
    });
    expect(readFiscalReceipt(receiptUrl().slice(0, 200))).toEqual({ ok: false, error: 'damaged' });
    expect(readFiscalReceipt('https://suf.purs.gov.rs/v/?vl=%%%')).toEqual({
      ok: false,
      error: 'notFiscalQr',
    });
  });
});
