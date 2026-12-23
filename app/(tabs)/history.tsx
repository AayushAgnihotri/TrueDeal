import React from 'react';
import { useRouter } from 'expo-router';
import { History } from 'lucide-react-native';
import { EmptyState, Screen, SectionHeader } from '@/src/components';
import { en } from '@/src/i18n/en';
import { useTheme } from '@/src/theme/useTheme';

export default function HistoryScreen() {
  const { colors } = useTheme();
  const router = useRouter();

  return (
    <Screen>
      <SectionHeader title={en.history.title} />
      <EmptyState
        icon={<History size={22} color={colors.textMuted} />}
        title={en.history.emptyTitle}
        body={en.history.emptyBody}
        actionLabel={en.home.exploreTemplates}
        onAction={() => router.push('/')}
      />
    </Screen>
  );
}
