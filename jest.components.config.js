/** @type {import('jest').Config} */
module.exports = {
  preset: 'ts-jest',
  testEnvironment: 'node',
  roots: ['<rootDir>/src'],
  testMatch: ['**/__tests__/**/*.test.tsx'],
  moduleNameMapper: {
    '^@/(.*)$': '<rootDir>/$1',
    '^react-native$': '<rootDir>/src/components/__tests__/__mocks__/react-native.ts',
    '^lucide-react-native$': '<rootDir>/src/components/__tests__/__mocks__/lucide.ts',
    '^react-native-svg$': '<rootDir>/src/components/__tests__/__mocks__/svg.ts',
    '^@react-native-community/slider$': '<rootDir>/src/components/__tests__/__mocks__/slider.ts',
  },
  transform: {
    '^.+\\.tsx?$': [
      'ts-jest',
      {
        tsconfig: {
          jsx: 'react-jsx',
        },
      },
    ],
  },
};
