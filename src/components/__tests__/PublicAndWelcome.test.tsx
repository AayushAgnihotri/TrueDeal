/// <reference types="jest" />
import React from 'react';
import { fireEvent, render } from '@testing-library/react-native';
import { router } from 'expo-router';
import NativeMobileWelcome from '@/src/screens/NativeMobileWelcome';
import PublicLandingPage from '@/src/screens/PublicLandingPage';
import { useAuthStore } from '@/src/store/authStore';
import { ThemeProvider } from '@/src/theme/ThemeProvider';

jest.mock('expo-router', () => ({
  router: {
    push: jest.fn(),
    replace: jest.fn(),
    back: jest.fn(),
  },
  useRouter: () => router,
}));

jest.mock('@react-native-async-storage/async-storage', () => ({
  getItem: jest.fn(async () => null),
  setItem: jest.fn(async () => {}),
  removeItem: jest.fn(async () => {}),
  multiRemove: jest.fn(async () => {}),
}));

jest.mock('expo-linking', () => ({
  createURL: jest.fn((p: string) => `truedeal://${p}`),
}));

jest.mock('expo-web-browser', () => ({
  maybeCompleteAuthSession: jest.fn(),
  openAuthSessionAsync: jest.fn(),
}));

jest.mock('react-native-safe-area-context', () => ({
  SafeAreaView: ({ children }: { children: React.ReactNode }) => children,
  SafeAreaProvider: ({ children }: { children: React.ReactNode }) => children,
  useSafeAreaInsets: () => ({ top: 0, right: 0, bottom: 0, left: 0 }),
}));

describe('P9.7B Public Website & Native Mobile Welcome', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    useAuthStore.setState({ mode: 'guest', user: null });
  });

  test('PublicLandingPage updates live decision instrument and routes guests to /app', async () => {
    const { getByText, getAllByText } = await render(
      <ThemeProvider>
        <PublicLandingPage />
      </ThemeProvider>,
    );

    expect(getByText(/Think beyond the/i)).toBeTruthy();
    expect(getByText('That price is only the beginning.')).toBeTruthy();

    await fireEvent.press(getByText('48m'));
    expect(getByText(/1,24,400|124,400/)).toBeTruthy();

    await fireEvent.press(getAllByText('Explore as Guest')[0]);
    expect(router.push).toHaveBeenCalledWith('/app');
  });

  test('NativeMobileWelcome switches slides and enters /app as guest', async () => {
    const { getByText, getByLabelText } = await render(
      <ThemeProvider>
        <NativeMobileWelcome />
      </ThemeProvider>,
    );

    expect(getByText('Think beyond the price tag.')).toBeTruthy();
    await fireEvent.press(getByLabelText('Slide 2'));
    expect(getByText('Know when the winner flips.')).toBeTruthy();

    await fireEvent.press(getByText('Continue as Guest'));
    expect(router.replace).toHaveBeenCalledWith('/app');
  });
});
