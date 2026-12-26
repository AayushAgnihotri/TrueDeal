import React from 'react';
import { Platform } from 'react-native';
import NativeMobileWelcome from '@/src/screens/NativeMobileWelcome';
import PublicLandingPage from '@/src/screens/PublicLandingPage';

export default function MarketingEntryScreen() {
  if (Platform.OS === 'web') {
    return <PublicLandingPage />;
  }
  return <NativeMobileWelcome />;
}
