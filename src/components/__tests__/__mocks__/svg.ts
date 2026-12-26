import React from 'react';

const makeSvg = (name: string) => {
  const Comp = ({ children, ...props }: { children?: React.ReactNode }) =>
    React.createElement(name, props, children);
  Comp.displayName = name;
  return Comp;
};

export default makeSvg('Svg');
export const Circle = makeSvg('Circle');
export const Line = makeSvg('Line');
export const Path = makeSvg('Path');
export const Polyline = makeSvg('Polyline');
export const Rect = makeSvg('Rect');
