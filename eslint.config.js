// https://docs.expo.dev/guides/using-eslint/
const { defineConfig } = require('eslint/config');
const expoConfig = require('eslint-config-expo/flat');
const prettierRecommended = require('eslint-plugin-prettier/recommended');

module.exports = defineConfig([
  expoConfig,
  prettierRecommended,
  {
    // Android runs the app on Hermes, which lacks these Intl APIs: calling them crashes the screen.
    files: ['packages/core/src/**/*.{ts,tsx}', 'apps/mobile/src/**/*.{ts,tsx}'],
    ignores: ['**/__tests__/**'],
    rules: {
      'no-restricted-properties': [
        'error',
        ...['PluralRules', 'RelativeTimeFormat', 'ListFormat', 'DisplayNames', 'Segmenter'].map(
          (property) => ({
            object: 'Intl',
            property,
            message: 'Not available on Hermes (Android). See pluralForm in core i18n.ts.',
          }),
        ),
      ],
    },
  },
  {
    ignores: [
      '**/dist/*',
      '**/.expo/*',
      '**/expo-env.d.ts',
      'design/*',
      'apps/mobile/ios/*',
      'apps/mobile/android/*',
      'packages/core/drizzle/migrations.js',
    ],
  },
]);
