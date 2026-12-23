import React, { useState } from 'react';
import { Modal, Pressable, StyleSheet, Text, View } from 'react-native';
import { HelpCircle, X } from 'lucide-react-native';
import { layout, radius, spacing, typography } from '@/src/theme/tokens';
import { useTheme } from '@/src/theme/useTheme';

interface TooltipProps {
  title?: string;
  text: string;
  accessibilityLabel?: string;
}

export function Tooltip({ title, text, accessibilityLabel }: TooltipProps) {
  const { colors } = useTheme();
  const [open, setOpen] = useState(false);

  return (
    <>
      <Pressable
        onPress={() => setOpen(true)}
        accessibilityRole="button"
        accessibilityLabel={accessibilityLabel ?? `Help: ${title ?? text}`}
        hitSlop={8}
        style={styles.trigger}
      >
        <HelpCircle size={18} color={colors.textMuted} />
      </Pressable>

      <Modal
        visible={open}
        transparent
        animationType="fade"
        onRequestClose={() => setOpen(false)}
      >
        <Pressable style={styles.backdrop} onPress={() => setOpen(false)}>
          <Pressable
            onPress={(e) => e.stopPropagation()}
            style={[
              styles.popover,
              {
                backgroundColor: colors.surface,
                borderColor: colors.border,
              },
            ]}
          >
            <View style={styles.header}>
              <Text
                style={[
                  styles.title,
                  { color: colors.text, fontFamily: typography.fonts.semibold },
                ]}
              >
                {title ?? 'Info'}
              </Text>
              <Pressable
                onPress={() => setOpen(false)}
                accessibilityRole="button"
                accessibilityLabel="Close help"
                hitSlop={8}
                style={styles.closeBtn}
              >
                <X size={18} color={colors.textMuted} />
              </Pressable>
            </View>
            <Text
              style={[
                styles.body,
                { color: colors.textMuted, fontFamily: typography.fonts.regular },
              ]}
            >
              {text}
            </Text>
          </Pressable>
        </Pressable>
      </Modal>
    </>
  );
}

const styles = StyleSheet.create({
  trigger: {
    minWidth: 28,
    minHeight: 28,
    alignItems: 'center',
    justifyContent: 'center',
  },
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(15, 23, 42, 0.45)',
    alignItems: 'center',
    justifyContent: 'center',
    padding: spacing[4],
  },
  popover: {
    width: '100%',
    maxWidth: 360,
    borderRadius: radius.card,
    borderWidth: 1,
    padding: spacing[4],
    gap: spacing[2],
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing[2],
  },
  title: {
    fontSize: typography.sizes.md,
    lineHeight: typography.lineHeights.md,
    flex: 1,
  },
  closeBtn: {
    minWidth: layout.minTouchTarget / 2,
    minHeight: layout.minTouchTarget / 2,
    alignItems: 'center',
    justifyContent: 'center',
  },
  body: {
    fontSize: typography.sizes.sm,
    lineHeight: typography.lineHeights.sm,
  },
});
