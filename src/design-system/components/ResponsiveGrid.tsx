import React from 'react';
import { StyleProp, StyleSheet, useWindowDimensions, View, ViewStyle } from 'react-native';
import { dsLayout, dsSpacing } from '../tokens/layout';

interface ResponsiveGridProps {
  children: React.ReactNode;
  columnsDesktop?: 2 | 3 | 4;
  columnsTablet?: 1 | 2;
  gap?: number;
  style?: StyleProp<ViewStyle>;
}

export function ResponsiveGrid({
  children,
  columnsDesktop = 2,
  columnsTablet = 2,
  gap = dsSpacing[4],
  style,
}: ResponsiveGridProps) {
  const { width } = useWindowDimensions();
  const cols =
    width >= dsLayout.desktopBreakpoint
      ? columnsDesktop
      : width >= dsLayout.tabletBreakpoint
        ? columnsTablet
        : 1;

  const items = React.Children.toArray(children);

  if (cols === 1) {
    return <View style={[styles.col, { gap }, style]}>{items}</View>;
  }

  return (
    <View style={[styles.grid, { gap }, style]}>
      {items.map((child, idx) => (
        <View
          key={idx}
          style={{
            flexGrow: 1,
            flexShrink: 1,
            flexBasis: `${Math.floor(100 / cols) - 2}%`,
            minWidth: cols >= 3 ? 260 : 320,
          }}
        >
          {child}
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  col: {
    flexDirection: 'column',
    width: '100%',
  },
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    width: '100%',
    alignItems: 'stretch',
  },
});
