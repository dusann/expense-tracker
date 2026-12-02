import { formatAmount, MAX_WHOLE_DIGITS, parseAmountInput, roundToWhole } from '../money';

describe('parseAmountInput', () => {
  it.each([
    ['1250', 125000],
    ['1250,5', 125050],
    ['1250,50', 125050],
    ['1250,05', 125005],
    ['1250,', 125000],
    [',5', 50],
    ['0', 0],
    ['0,01', 1],
    ['007', 700],
  ])('parses %p as %p minor units', (input, expected) => {
    expect(parseAmountInput(input)).toBe(expected);
  });

  it.each(['', ',', '1,2,3', '1,234', '1.250', '12a', '-5', ' 5'])('rejects %p', (input) => {
    expect(parseAmountInput(input)).toBeNull();
  });

  it('rejects amounts with more whole digits than allowed', () => {
    expect(parseAmountInput('9'.repeat(MAX_WHOLE_DIGITS))).toBe(
      Number('9'.repeat(MAX_WHOLE_DIGITS)) * 100,
    );
    expect(parseAmountInput('9'.repeat(MAX_WHOLE_DIGITS + 1))).toBeNull();
  });
});

describe('formatAmount', () => {
  it.each([
    [13020000, '130.200'],
    [125000, '1.250'],
    [125050, '1.250,50'],
    [125005, '1.250,05'],
    [45000, '450'],
    [0, '0'],
    [50, '0,50'],
    [123456700, '1.234.567'],
  ])('formats %p as %p', (minor, expected) => {
    expect(formatAmount(minor)).toBe(expected);
  });

  it('rejects non-integer minor units', () => {
    expect(() => formatAmount(1.5)).toThrow();
  });
});

describe('roundToWhole', () => {
  it.each([
    [429967, 430000],
    [429949, 429900],
    [50, 100],
    [0, 0],
  ])('rounds %p to %p', (minor, expected) => {
    expect(roundToWhole(minor)).toBe(expected);
  });
});
