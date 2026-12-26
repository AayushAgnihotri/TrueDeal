import React from 'react';
import {
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  StyleProp,
  StyleSheet,
  useWindowDimensions,
  View,
  ViewStyle,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { dsLayout } from '@/src/design-system';
import { layout, spacing } from '@/src/theme/tokens';
import { useTheme } from '@/src/theme/useTheme';
import { SidebarNav } from './SidebarNav';

interface ScreenProps {
  children: React.ReactNode;
  scroll?: boolean;
  hideSidebar?: boolean;
  style?: StyleProp<ViewStyle>;
  contentContainerStyle?: StyleProp<ViewStyle>;
  footer?: React.ReactNode;
}

export function Screen({
  children,
  scroll = true,
  hideSidebar = false,
  style,
  contentContainerStyle,
  footer,
}: ScreenProps) {
  const { colors } = useTheme();
  const { width } = useWindowDimensions();
  const showSidebar = !hideSidebar && width >= dsLayout.desktopBreakpoint;

  const inner = scroll ? (
    <ScrollView
      contentContainerStyle={[
        styles.scrollContent,
        showSidebar ? styles.desktopScrollPadding : undefined,
        contentContainerStyle,
      ]}
      keyboardShouldPersistTaps="handled"
      showsVerticalScrollIndicator={false}
    >
      <View style={styles.maxWidthWrapper}>{children}</View>
    </ScrollView>
  ) : (
    <View style={[styles.flex, styles.staticContent, contentContainerStyle]}>
      <View style={[styles.maxWidthWrapper, styles.flex]}>{children}</View>
    </View>
  );

  return (
    <SafeAreaView
      edges={['left', 'right', 'bottom']}
      style={[styles.safeArea, { backgroundColor: colors.bg }, style]}
    >
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        style={styles.flex}
      >
        <View style={styles.shellRow}>
          {showSidebar ? <SidebarNav /> : null}
          <View style={styles.mainColumn}>
            {inner}
            {footer ? (
              <View
                style={[
                  styles.footer,
                  {
                    backgroundColor: colors.surface,
                    borderTopColor: colors.border,
                  },
                ]}
              >
                <View style={styles.maxWidthWrapper}>{footer}</View>
              </View>
            ) : null}
          </View>
        </View>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
  },
  flex: {
    flex: 1,
  },
  shellRow: {
    flex: 1,
    flexDirection: 'row',
  },
  mainColumn: {
    flex: 1,
    minWidth: 0,
  },
  scrollContent: {
    paddingHorizontal: spacing[4],
    paddingTop: spacing[4],
    paddingBottom: spacing[8],
    alignItems: 'center',
  },
  desktopScrollPadding: {
    paddingHorizontal: spacing[8],
    paddingTop: spacing[6],
  },
  staticContent: {
    paddingHorizontal: spacing[4],
    paddingTop: spacing[4],
    alignItems: 'center',
  },
  maxWidthWrapper: {
    width: '100%',
    maxWidth: layout.maxContentWidth,
  },
  footer: {
    borderTopWidth: 1,
    paddingHorizontal: spacing[4],
    paddingVertical: spacing[3],
    alignItems: 'center',
  },
});
