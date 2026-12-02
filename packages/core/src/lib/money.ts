// Money is always an integer in minor units (1 RSD = 100 para). Convert only for display.

/** Longest whole part the keypad accepts; keeps every amount well inside Number.MAX_SAFE_INTEGER. */
export const MAX_WHOLE_DIGITS = 12;

const KEYPAD_INPUT = new RegExp(`^(\\d{0,${MAX_WHOLE_DIGITS}})(?:,(\\d{0,2}))?$`);

/**
 * Parses keypad input (digits and at most one decimal comma, up to 2 decimals) into minor units.
 * Returns null when the input is empty or not a valid amount.
 */
export function parseAmountInput(input: string): number | null {
  const match = KEYPAD_INPUT.exec(input);
  if (!match) return null;
  const whole = match[1] ?? '';
  const fraction = match[2] ?? '';
  if (whole === '' && fraction === '') return null;
  return Number(whole || '0') * 100 + Number(fraction.padEnd(2, '0'));
}

const wholeFormat = new Intl.NumberFormat('sr-RS', { maximumFractionDigits: 0 });
const fractionFormat = new Intl.NumberFormat('sr-RS', {
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});

/** Formats minor units in sr-RS style: 130.200, or 1.250,50 when there is a fraction. */
export function formatAmount(minor: number): string {
  if (!Number.isInteger(minor)) throw new Error(`Amount must be integer minor units, got ${minor}`);
  return minor % 100 === 0 ? wholeFormat.format(minor / 100) : fractionFormat.format(minor / 100);
}

/** Rounds minor units to whole currency units (for averages: 4.299,67 → 4.300). */
export function roundToWhole(minor: number): number {
  return Math.round(minor / 100) * 100;
}
