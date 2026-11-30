import { MAX_WHOLE_DIGITS, parseAmountInput } from '../money';
import { applyKey, formatKeypadInput, inputFromMinor, type KeypadKey } from '../keypad';

const type = (keys: string, start = '') =>
  [...keys].reduce(
    (input, k) => applyKey(input, (k === '<' ? 'backspace' : k) as KeypadKey),
    start,
  );

describe('applyKey', () => {
  it('types 1.250 in four taps', () => {
    expect(type('1250')).toBe('1250');
  });

  it('adds one decimal comma, with a leading zero when empty', () => {
    expect(type(',5')).toBe('0,5');
    expect(type('12,,5')).toBe('12,5');
  });

  it('allows at most two decimals', () => {
    expect(type('9,999')).toBe('9,99');
  });

  it('replaces a lone leading zero', () => {
    expect(type('007')).toBe('7');
    expect(type('0,05')).toBe('0,05');
  });

  it('caps the whole part', () => {
    expect(type('1'.repeat(MAX_WHOLE_DIGITS + 3))).toBe('1'.repeat(MAX_WHOLE_DIGITS));
  });

  it('backspaces, including the comma', () => {
    expect(type('12,5<<')).toBe('12');
    expect(type('<')).toBe('');
  });

  it('always produces parseable input', () => {
    for (const keys of ['1250', ',5', '9,999', '0,05', '12,']) {
      expect(parseAmountInput(type(keys))).not.toBeNull();
    }
  });
});

describe('formatKeypadInput', () => {
  it.each([
    ['', '0'],
    ['1250', '1.250'],
    ['1250,', '1.250,'],
    ['1250,5', '1.250,5'],
    ['0,05', '0,05'],
    ['130200', '130.200'],
  ])('shows %p as %p', (input, shown) => {
    expect(formatKeypadInput(input)).toBe(shown);
  });
});

describe('inputFromMinor', () => {
  it.each([
    [125000, '1250'],
    [125050, '1250,50'],
    [125005, '1250,05'],
    [0, ''],
  ])('turns %p into %p', (minor, input) => {
    expect(inputFromMinor(minor)).toBe(input);
    if (minor > 0) expect(parseAmountInput(input)).toBe(minor);
  });
});
