// Plain Node tests: core has no UI. The migrations import .sql files as strings (inline-import),
// as they do in the apps' bundlers.
module.exports = {
  testEnvironment: 'node',
  transform: {
    '\\.[jt]sx?$': [
      'babel-jest',
      {
        presets: ['@babel/preset-typescript'],
        plugins: [
          '@babel/plugin-transform-modules-commonjs',
          ['inline-import', { extensions: ['.sql'] }],
        ],
      },
    ],
  },
};
