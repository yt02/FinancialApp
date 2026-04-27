module.exports = {
  preset: "jest-expo",
  testEnvironment: "node",
  testPathIgnorePatterns: ["/node_modules/", "<rootDir>/FinancialApp/"],
  collectCoverage: false, // set to true locally or in CI to generate a report
  collectCoverageFrom: [
    "src/services/**/*.ts",
    "src/hooks/**/*.ts",
    "src/utils/**/*.ts",
    "src/store/**/*.ts",
    "!src/**/*.d.ts"
  ],
  coverageReporters: ["text-summary", "lcov"],
  // Enforce minimum coverage thresholds.
  // Increment these as the test suite matures.
  coverageThreshold: {
    global: {
      branches: 40,
      functions: 40,
      lines: 40,
      statements: 40
    }
  }
};
