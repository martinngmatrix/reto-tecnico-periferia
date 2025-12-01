module.exports = {
  preset: 'ts-jest',
  
  testEnvironment: 'node',
  
  testMatch: [
    "**/src/**/*.test.ts",
    "**/src/**/*.spec.ts"
  ],

  testPathIgnorePatterns: [
    "/node_modules/",
    "/.serverless/",
    "/dist/"
  ],

  moduleFileExtensions: ['ts', 'js', 'json', 'node'],

  collectCoverage: true,
  coverageDirectory: 'coverage',
  collectCoverageFrom: [
    "src/**/*.ts",
    "!src/handler.ts"
  ],

  setupFiles: [
    './jest.setup.js'
  ],
};