// Accessibility: every text colour on every background it's used on meets WCAG AA (4.5:1).
import { colors } from '../tokens';

const luminance = (hex: string) => {
  const [r, g, b] = [1, 3, 5].map((i) => {
    const c = parseInt(hex.slice(i, i + 2), 16) / 255;
    return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r! + 0.7152 * g! + 0.0722 * b!;
};

export const contrast = (a: string, b: string) => {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (hi! + 0.05) / (lo! + 0.05);
};

// [text, background, where]
const pairs: [keyof typeof colors, keyof typeof colors, string][] = [
  ['text', 'bg', 'screen text'],
  ['text', 'surface', 'card text'],
  ['textSecondary', 'bg', 'labels on the screen'],
  ['textSecondary', 'surface', 'meta text in cards'],
  ['textSecondary', 'neutralTint', 'Paused / Archived tags'],
  ['textSecondary', 'segmentedBg', 'inactive segment'],
  ['textSecondary', 'selectedTintSoft', 'radio card subtitle'],
  ['primaryText', 'surface', 'links, active tab'],
  ['primaryText', 'bg', 'links on the screen'],
  ['primaryPressed', 'selectedTint', 'selected chip label'],
  ['recurringTagText', 'recurringTint', 'Varies tag'],
  ['onPrimary', 'primary', 'primary button'],
  ['toastText', 'toastBg', 'toast message'],
  ['toastAction', 'toastBg', 'toast Undo'],
  ['onDestructive', 'destructiveBg', 'swipe Delete'],
  ['error', 'surface', 'form errors'],
];

it.each(pairs)('%s on %s (%s) is at least 4.5:1', (text, background) => {
  expect(contrast(colors[text], colors[background])).toBeGreaterThanOrEqual(4.5);
});
