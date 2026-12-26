import React from 'react';

const makeComp = (name: string) => {
  const Comp = ({ children, ...props }: { children?: React.ReactNode }) =>
    React.createElement(name, props, children);
  Comp.displayName = name;
  return Comp;
};

export const View = makeComp('View');
export const Text = makeComp('Text');
export const ScrollView = makeComp('ScrollView');
export const Pressable = makeComp('Pressable');
export const TextInput = makeComp('TextInput');
export const StyleSheet = {
  create: <T extends Record<string, unknown>>(styles: T): T => styles,
  flatten: (s: unknown) => s,
};
export const Platform = { OS: 'web', select: (obj: Record<string, unknown>) => obj.web ?? obj.default };
export const useColorScheme = () => 'light';
export const useWindowDimensions = () => ({
  width: 1440,
  height: 900,
  scale: 1,
  fontScale: 1,
});
export const AccessibilityInfo = {
  isReduceMotionEnabled: () => Promise.resolve(false),
  addEventListener: () => ({ remove: () => {} }),
};
