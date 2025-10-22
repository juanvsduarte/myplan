import React from 'react';


import type { ModalComponentHook } from './types';

export const useModalComponent: ModalComponentHook = (_props, _ref) => {
  const iconRef = React.useRef<HTMLDivElement>(null);
  const resolvedRef = (_ref || iconRef) as React.RefObject<HTMLDivElement>;

  return { props: _props, ref: resolvedRef };
};

