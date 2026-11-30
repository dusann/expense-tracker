// The Add sheet's custom keypad edits a plain string: digits, at most one decimal comma, ≤ 2 decimals.
import { MAX_WHOLE_DIGITS } from './money';

export type KeypadKey =
  '0' | '1' | '2' | '3' | '4' | '5' | '6' | '7' | '8' | '9' | ',' | 'backspace';

export function applyKey(input: string, key: KeypadKey): string {
  if (key === 'backspace') return input.slice(0, -1);
  const [whole, fraction] = input.split(',');
  if (key === ',') return fraction !== undefined ? input : `${whole || '0'},`;
  if (fraction !== undefined) return fraction.length >= 2 ? input : input + key;
  if (whole === '0') return key;
  return (whole ?? '').length >= MAX_WHOLE_DIGITS ? input : input + key;
}

const grouping = new Intl.NumberFormat('sr-RS', { maximumFractionDigits: 0 });

/** Display form while typing: groups the whole part, keeps a trailing comma or partial decimals. */
export function formatKeypadInput(input: string): string {
  const [whole, fraction] = input.split(',');
  const shownWhole = grouping.format(Number(whole || '0'));
  return fraction === undefined ? shownWhole : `${shownWhole},${fraction}`;
}

/** Keypad input for an existing amount (edit mode). */
export function inputFromMinor(minor: number): string {
  if (minor === 0) return '';
  const whole = Math.floor(minor / 100);
  const cents = minor % 100;
  return cents === 0 ? String(whole) : `${whole},${String(cents).padStart(2, '0')}`;
}
