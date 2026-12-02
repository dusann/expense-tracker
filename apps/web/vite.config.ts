/// <reference types="vitest/config" />
import babel from '@rolldown/plugin-babel';
import react, { reactCompilerPreset } from '@vitejs/plugin-react';
import { fileURLToPath } from 'node:url';

import { defineConfig, type Plugin } from 'vite';

/** Drizzle migrations (in @expense-tracker/core) import .sql files as strings. */
function sqlAsString(): Plugin {
  return {
    name: 'sql-as-string',
    transform(code, id) {
      if (id.endsWith('.sql'))
        return { code: `export default ${JSON.stringify(code)};`, map: null };
    },
  };
}

/**
 * xlsx-js-style requires a 470 KB codepage table it only needs for legacy formats; we only
 * write .xlsx (UTF-8), so it resolves to an empty module (as in the mobile app's Metro config).
 */
function noCodepages(): Plugin {
  const id = '\0empty-cpexcel';
  return {
    name: 'no-xlsx-codepages',
    enforce: 'pre',
    resolveId(source, importer) {
      if (source === './cpexcel.js' && importer?.includes('xlsx-js-style')) return id;
    },
    load(loaded) {
      if (loaded === id) return 'export default {};';
    },
  };
}

export default defineConfig({
  resolve: { alias: { '@': fileURLToPath(new URL('./src', import.meta.url)) } },
  plugins: [
    sqlAsString(),
    noCodepages(),
    react(),
    // Same React Compiler as the mobile app (core's useDbQuery opts out with 'use no memo').
    babel({ presets: [reactCompilerPreset()] }),
  ],
  optimizeDeps: {
    // Compiled from source like the app's own code (it's a workspace package with .ts files).
    exclude: ['@expense-tracker/core'],
  },
  test: {
    environment: 'jsdom',
    globals: true,
    setupFiles: ['./src/test/setup.ts'],
    // sql.js loads its WebAssembly from node_modules in tests.
    server: { deps: { inline: ['@expense-tracker/core'] } },
  },
});
