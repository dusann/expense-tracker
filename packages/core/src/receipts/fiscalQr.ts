// F12: reads the QR code printed on Serbian fiscal receipts, offline. The QR holds the verification
// URL https://suf.purs.gov.rs/v/?vl=<base64>; its payload carries the exact total and the receipt's
// date and time. The URL is never opened: the app stays offline.
//
// Payload layout (as decoded by the open-source turanjanin/serbian-fiscal-receipts-parser):
//   0 version u8 · 1 requestedBy 8×ASCII · 9 signedBy 8×ASCII · 17 totalCounter u32 LE ·
//   21 transactionTypeCounter u32 LE · 25 totalAmount u64 LE (1/10000 of the currency) ·
//   33 dateTime u64 BE (Unix ms) · 41 invoiceType u8 · 42 transactionType u8 · 43 buyerIdLength u8 ·
//   44 buyerId · encrypted internal data (256 or 512) · signature (256) · MD5 of all before (16)
import { toLocalIso } from '../lib/dates';
import { md5 } from '../lib/md5';

export type FiscalReceipt = {
  /** Total in minor units (para). */
  amountMinor: number;
  /** When the receipt was issued, local ISO. */
  spentAt: string;
  /** Unique per receipt: catches scanning the same receipt twice. */
  receiptRef: string;
  /** The shop's secure element, so the app can remember a category per shop. */
  shopId: string;
};

export type ReceiptReadError =
  /** Not a fiscal receipt QR (another QR code, a link, text). */
  | 'notFiscalQr'
  /** A fiscal QR, but its data doesn't check out (misread or cut off). */
  | 'damaged'
  /** A refund: money back, not spending. */
  | 'refund'
  /** Proforma, training or copy receipt: not a purchase. */
  | 'notSale';

export type ReceiptReadResult =
  { ok: true; receipt: FiscalReceipt } | { ok: false; error: ReceiptReadError };

const HOST = /^https?:\/\/suf\.purs\.gov\.rs\/v\/?\?(.*)$/i;
const HEADER = 44;
const SIGNATURE = 256;
const HASH = 16;

/** TaxCore invoice types: Normal 0, Proforma 1, Copy 2, Training 3, Advance 4. */
const PURCHASE_INVOICE_TYPES = new Set([0, 4]);
const TRANSACTION_REFUND = 1;

export function readFiscalReceipt(text: string): ReceiptReadResult {
  const vl = verificationParam(text.trim());
  if (vl === null) return { ok: false, error: 'notFiscalQr' };
  const bytes = decodeBase64(vl);
  if (!bytes || !isWellFormed(bytes)) return { ok: false, error: 'damaged' };

  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  const requestedBy = ascii(bytes, 1, 8);
  const signedBy = ascii(bytes, 9, 8);
  const totalCounter = view.getUint32(17, true);
  const total = view.getUint32(25, true) + view.getUint32(29, true) * 2 ** 32;
  const issuedMs = view.getUint32(33, false) * 2 ** 32 + view.getUint32(37, false);
  const invoiceType = bytes[41]!;
  const transactionType = bytes[42]!;

  if (transactionType === TRANSACTION_REFUND) return { ok: false, error: 'refund' };
  if (!PURCHASE_INVOICE_TYPES.has(invoiceType)) return { ok: false, error: 'notSale' };
  if (total <= 0 || !Number.isFinite(issuedMs)) return { ok: false, error: 'damaged' };

  return {
    ok: true,
    receipt: {
      amountMinor: Math.round(total / 100),
      spentAt: toLocalIso(new Date(issuedMs)),
      receiptRef: `${requestedBy}-${signedBy}-${totalCounter}`,
      shopId: requestedBy,
    },
  };
}

/** The shop (`requestedBy`) of a `receiptRef`: what is left after `-signedBy-totalCounter`. */
export function shopIdOfReceiptRef(receiptRef: string): string {
  const counterDash = receiptRef.lastIndexOf('-');
  const signedByDash = receiptRef.lastIndexOf('-', counterDash - 1);
  return signedByDash < 0 ? receiptRef : receiptRef.slice(0, signedByDash);
}

/** The `vl` value of a verification URL, or null for anything else. */
function verificationParam(text: string): string | null {
  const query = HOST.exec(text)?.[1];
  if (query === undefined) return null;
  for (const pair of query.split('&')) {
    const [key, value] = pair.split('=', 2) as [string, string | undefined];
    if (key !== 'vl' || value === undefined) continue;
    // Restore '=' padding cut by split('=', 2), then undo URL encoding ('+' may arrive as ' ').
    const raw = pair.slice(3);
    try {
      return decodeURIComponent(raw).replace(/ /g, '+');
    } catch {
      return null;
    }
  }
  return null;
}

/** Length and checksum must match the layout: guards against a misread QR. */
function isWellFormed(bytes: Uint8Array): boolean {
  if (bytes.length < HEADER) return false;
  const buyerIdLength = bytes[43]!;
  const encrypted = bytes.length - HEADER - buyerIdLength - SIGNATURE - HASH;
  if (encrypted !== 256 && encrypted !== 512) return false;
  const body = bytes.subarray(0, bytes.length - HASH);
  const hash = md5(body);
  return hash.every((b, i) => b === bytes[bytes.length - HASH + i]);
}

function ascii(bytes: Uint8Array, start: number, length: number): string {
  return String.fromCharCode(...bytes.subarray(start, start + length))
    .replace(/\0/g, '')
    .trim();
}

const ALPHABET = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/';
const LOOKUP = new Map([...ALPHABET].map((c, i) => [c, i]));
LOOKUP.set('-', 62);
LOOKUP.set('_', 63);

/** Standard or URL-safe base64, padding optional. Own decoder: no dependency on atob. */
export function decodeBase64(text: string): Uint8Array | null {
  const clean = text.replace(/=+$/, '');
  if (clean.length % 4 === 1) return null;
  const out = new Uint8Array(Math.floor((clean.length * 3) / 4));
  let bits = 0;
  let value = 0;
  let index = 0;
  for (const char of clean) {
    const digit = LOOKUP.get(char);
    if (digit === undefined) return null;
    value = (value << 6) | digit;
    bits += 6;
    if (bits >= 8) {
      bits -= 8;
      out[index++] = (value >> bits) & 0xff;
    }
  }
  return out;
}
