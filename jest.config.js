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
  setupFiles: ['react-native-gesture-handler/jestSetup', '<rootDir>/jest.setup.ts'],
  moduleNameMapper: {
    '^lucide-react-native$':
      '<rootDir>/node_modules/lucide-react-native/dist/cjs/lucide-react-native.js',
  },
};
