import { md5 } from '../../lib/md5';
import { readFiscalReceipt, shopIdOfReceiptRef } from '../fiscalQr';
import { receiptUrl } from '../testReceipt';

const hex = (bytes: Uint8Array) => [...bytes].map((b) => b.toString(16).padStart(2, '0')).join('');
const bytesOf = (text: string) => Uint8Array.from(text, (c) => c.charCodeAt(0));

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

describe('shopIdOfReceiptRef', () => {
  it('is the requestedBy part of the reference', () => {
    expect(shopIdOfReceiptRef('ABCD1234-EFGH5678-4711')).toBe('ABCD1234');
    expect(shopIdOfReceiptRef('AB-CD1234-EFGH5678-4711')).toBe('AB-CD1234');
  });

  it('matches the shopId of a decoded receipt', () => {
    const result = readFiscalReceipt(receiptUrl({ total: 1000000, issued: new Date(2026, 0, 1) }));
    if (!result.ok) throw new Error(result.error);
    expect(shopIdOfReceiptRef(result.receipt.receiptRef)).toBe(result.receipt.shopId);
  });
});
