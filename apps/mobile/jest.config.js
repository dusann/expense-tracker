const expoPreset = require('jest-expo/jest-preset');

// Compile app code with the React Compiler, exactly like Metro does (app.json experiments.reactCompiler),
// so tests catch memoization bugs that only appear in the real app.
const [babelJest, babelOptions = {}] = expoPreset.transform['\\.[jt]sx?$'];

/** jest-expo defaults. Lucide's package exports resolve to an .mjs file under Jest, so use its CJS build. */
module.exports = {
  preset: 'jest-expo',
  transform: {
    '\\.[jt]sx?$': [
      babelJest,
      { ...babelOptions, caller: { ...babelOptions.caller, supportsReactCompiler: true } },
    ],
  },
  setupFiles: ['<rootDir>/jest.setup.ts'],
  setupFilesAfterEnv: ['<rootDir>/jest.after-env.ts'],
  moduleNameMapper: {
    // Node's require condition picks the CJS build (the package is hoisted to the repo root).
    '^lucide-react-native$': require.resolve('lucide-react-native'),
  },
};
