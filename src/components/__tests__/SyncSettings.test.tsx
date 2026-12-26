/// <reference types="jest" />
import React from 'react';
import { fireEvent, render } from '@testing-library/react-native';
import SyncCenterScreen from '../../../app/sync';
import { useAuthStore } from '@/src/store/authStore';
import { useSyncStore } from '@/src/services/sync';
import { ThemeProvider } from '@/src/theme/ThemeProvider';

jest.mock('expo-router', () => ({
  router: {
    push: jest.fn(),
    back: jest.fn(),
    replace: jest.fn(),
  },
}));

jest.mock('@react-native-async-storage/async-storage', () => ({
  getItem: jest.fn(async () => null),
  setItem: jest.fn(async () => {}),
  removeItem: jest.fn(async () => {}),
  multiRemove: jest.fn(async () => {}),
}));

jest.mock('expo-linking', () => ({
  createURL: jest.fn((path: string) => `truedeal://${path}`),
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

jest.mock('../Screen', () => ({
  Screen: ({ children }: { children: React.ReactNode }) => children,
}));

describe('SyncCenterScreen', () => {
  beforeEach(() => {
    useAuthStore.setState({
      user: { id: 'user-1', email: 'test@truedeal.app' } as never,
      mode: 'authenticated',
    });
  });

  test('renders open conflict details and triggers Keep This Device Version resolution', async () => {
    const resolveConflictMock = jest.fn(async () => {});
    const syncNowMock = jest.fn(async () => {});

    useSyncStore.setState({
      ownerId: 'user-1',
      statusLabel: 'conflict_detected',
      pendingCount: 1,
      failedCount: 0,
      conflictCount: 1,
      lastSyncedAt: '2026-12-26T12:00:00.000Z',
      conflicts: [
        {
          id: 'conflict-1',
          ownerId: 'user-1',
          recordKind: 'studio',
          localId: 'studio-1',
          title: 'Studio A',
          baseRevision: 1,
          localRevision: 2,
          remoteRevision: 2,
          localPayload: { title: 'Studio A', budget: 50000 },
          remotePayload: { title: 'Studio A', budget: 65000 },
          localUpdatedAt: '2026-12-26T12:01:00.000Z',
          remoteUpdatedAt: '2026-12-26T12:02:00.000Z',
          changedFieldsLocal: ['budget'],
          changedFieldsRemote: ['budget'],
          status: 'open',
          createdAt: '2026-12-26T12:03:00.000Z',
        },
      ],
      activity: [],
      resolveConflict: resolveConflictMock,
      syncNow: syncNowMock,
    });

    const { getByText } = await render(
      <ThemeProvider>
        <SyncCenterScreen />
      </ThemeProvider>,
    );

    expect(getByText(/Sync & Conflict Resolution/i)).toBeTruthy();
    expect(getByText(/Studio A/i)).toBeTruthy();
    expect(getByText(/budget/i)).toBeTruthy();

    await fireEvent.press(getByText("Keep This Device's Version"));
    expect(resolveConflictMock).toHaveBeenCalledWith('conflict-1', 'keep_local');

    await fireEvent.press(getByText('Sync Now'));
    expect(syncNowMock).toHaveBeenCalled();
  });
});
