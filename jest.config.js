module.exports = {
  testEnvironment: 'jsdom',
  setupFilesAfterEnv: ['<rootDir>/jest.setup.js'],
  testPathIgnorePatterns: [
    '<rootDir>/.next/', 
    '<rootDir>/node_modules/'
  ],
  moduleNameMapper: {
    '^@/(.*)$': '<rootDir>/$1',
  },
  transform: {
    '^.+\\.(js|jsx)$': ['babel-jest', { presets: ['next/babel'] }],
  },
  collectCoverageFrom: [
    'app/**/*.{js,jsx}',
    'lib/**/*.{js,jsx}',
    '!app/**/layout.js',
    '!app/**/loading.js',
    '!app/**/error.js',
    '!app/**/not-found.js',
    '!app/test*/**',
    '!app/debug*/**',
    '!app/diagnose/**',
    '!app/manual-user-creation/**',
    '!app/simple-test/**',
  ],
};
