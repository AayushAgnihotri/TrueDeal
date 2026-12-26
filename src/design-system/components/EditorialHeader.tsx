import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useRouter } from 'expo-router';
import { ChevronRight } from 'lucide-react-native';
import { useTheme } from '@/src/theme/useTheme';
import { dsSpacing } from '../tokens/layout';
import { dsTypography } from '../typography/scale';

export interface BreadcrumbItem {
  label: string;
  href?: string;
}

interface EditorialHeaderProps {
  eyebrow?: string;
  title: string;
  subtitle?: string;
  breadcrumbs?: BreadcrumbItem[];
  rightSlot?: React.ReactNode;
}

export function EditorialHeader({
  eyebrow,
  title,
  subtitle,
  breadcrumbs,
  rightSlot,
}: EditorialHeaderProps) {
  const { colors } = useTheme();
  const router = useRouter();

  return (
    <View style={styles.container}>
      {breadcrumbs && breadcrumbs.length > 0 ? (
        <View style={styles.breadcrumbs}>
          {breadcrumbs.map((crumb, idx) => (
            <View key={`${crumb.label}-${idx}`} style={styles.crumbItem}>
              {idx > 0 ? (
                <ChevronRight size={12} color={colors.textMuted} />
              ) : null}
              {crumb.href ? (
                <Pressable
                  onPress={() => router.push(crumb.href as never)}
                  accessibilityRole="link"
                >
                  <Text
                    style={[
                      dsTypography.caption,
                      { color: colors.primary },
                    ]}
                  >
                    {crumb.label}
                  </Text>
                </Pressable>
              ) : (
                <Text style={[dsTypography.caption, { color: colors.textMuted }]}>
                  {crumb.label}
                </Text>
              )}
            </View>
          ))}
        </View>
      ) : null}

      <View style={styles.row}>
        <View style={styles.titleBlock}>
          {eyebrow ? (
            <Text style={[dsTypography.eyebrow, { color: colors.accent }]}>
              {eyebrow}
            </Text>
          ) : null}
          <Text
            accessibilityRole="header"
            style={[dsTypography.editorialTitle, { color: colors.text }]}
          >
            {title}
          </Text>
          {subtitle ? (
            <Text style={[dsTypography.body, { color: colors.textMuted }]}>
              {subtitle}
            </Text>
          ) : null}
        </View>
        {rightSlot ? <View style={styles.rightSlot}>{rightSlot}</View> : null}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    gap: dsSpacing[2],
    marginBottom: dsSpacing[2],
  },
  breadcrumbs: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    gap: dsSpacing[1],
  },
  crumbItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: dsSpacing[1],
  },
  row: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    alignItems: 'flex-end',
    gap: dsSpacing[4],
  },
  titleBlock: {
    flex: 1,
    minWidth: 240,
    gap: dsSpacing[1],
  },
  rightSlot: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    gap: dsSpacing[2],
  },
});
