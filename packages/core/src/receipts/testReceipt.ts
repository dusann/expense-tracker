// Test helper (like db/test-db.ts): builds a fiscal receipt QR text in the layout fiscalQr.ts reads, so
// core and app tests can scan a receipt without a real one. Not used by the apps.
import { md5 } from '../lib/md5';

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

/** A verification URL in the receipt QR layout; every field has a default. */
export function receiptUrl({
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
