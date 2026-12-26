import React from 'react';
import { useRouter } from 'expo-router';
import { AlertCircle } from 'lucide-react-native';
import { EmptyState, Screen } from '@/src/components';
import { en } from '@/src/i18n/en';
import { useTheme } from '@/src/theme/useTheme';

export default function NotFoundScreen() {
  const { colors } = useTheme();
  const router = useRouter();

  return (
    <Screen>
      <EmptyState
        icon={<AlertCircle size={24} color={colors.danger} />}
        title={en.notFound.title}
        body={en.notFound.body}
        actionLabel={en.notFound.goHome}
        onAction={() => router.replace('/app' as never)}
      />
    </Screen>
  );
}
