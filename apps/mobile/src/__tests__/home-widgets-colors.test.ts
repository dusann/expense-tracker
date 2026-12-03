// The Android home-screen widgets (modules/home-widgets) can't import core's tokens, so their
// colors.xml holds copies: `widget_<token>` must equal `colors.<token>`.
import { colors } from '@expense-tracker/core/theme/tokens';

// The app's tsconfig has no Node types (like jest.setup.ts's crypto); Jest's module wrapper
// provides __dirname.
declare const __dirname: string;
const { readFileSync } = jest.requireActual<{
  readFileSync(file: string, encoding: 'utf8'): string;
}>('fs');

const colorsXml = `${__dirname}/../../modules/home-widgets/android/src/main/res/values/colors.xml`;

function widgetColors(): [string, string][] {
  const xml = readFileSync(colorsXml, 'utf8');
  return [...xml.matchAll(/<color name="widget_(\w+)">([^<]+)<\/color>/g)].map((m) => [
    m[1]!,
    m[2]!.trim(),
  ]);
}

test('the widget colours are the app tokens', () => {
  const entries = widgetColors();
  expect(entries.map(([token]) => token).sort()).toEqual(
    ['border', 'onPrimary', 'primary', 'primaryPressed', 'selectedTint', 'surface'].sort(),
  );
  for (const [token, value] of entries) {
    expect({ token, value: value.toUpperCase() }).toEqual({
      token,
      value: colors[token as keyof typeof colors].toUpperCase(),
    });
  }
});
