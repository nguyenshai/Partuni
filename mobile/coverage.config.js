// What the system-test coverage run measures. Used by babel.config.js (when COVERAGE=1)
// and by tests/system/coverage.mjs (to count the files the app never loaded).
module.exports = {
  cwd: __dirname,
  include: ["app/**", "src/**"],
  exclude: ["**/__tests__/**", "**/__mocks__/**", "src/shared/api/mocks/**", "**/*.d.ts"],
};
