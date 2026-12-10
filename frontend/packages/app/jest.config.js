const path = require('node:path');

const APP_ROOT = path.resolve(__dirname);

module.exports = {
  testEnvironment: 'jsdom',
  testMatch: ['<rootDir>/src/**/*.test.ts', '<rootDir>/src/**/*.test.tsx'],
  transform: {
    '^.+\\.tsx?$': ['ts-jest', { isolatedModules: true }],
  },
  moduleNameMapper: {
    '\\.css$': '<rootDir>/../design-system/jest.styleMock.js',
    '^@/(.*)$': '<rootDir>/src/$1',
    '^@modules/(.*)$': '<rootDir>/src/modules/$1',
    '^@store/(.*)$': '<rootDir>/src/store/$1',
    '^@ui/(.*)$': '<rootDir>/src/ui/$1',
    '^@api/(.*)$': '<rootDir>/src/api/$1',
    '^@sagas/(.*)$': '<rootDir>/src/sagas/$1',
    '^@types/(.*)$': '<rootDir>/src/types/$1',
    '^@consts/(.*)$': '<rootDir>/src/consts/$1',
    '^@hooks/(.*)$': '<rootDir>/src/hooks/$1',
    '^@config$': '<rootDir>/src/config',
    '^@config/(.*)$': '<rootDir>/src/config/$1',
    '^@utils/(.*)$': '<rootDir>/src/utils/$1',
  },
  setupFilesAfterEnv: ['<rootDir>/jest.setup.js'],
};
