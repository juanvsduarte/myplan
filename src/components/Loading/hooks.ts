import React from 'react';

import type { LoadingComponentHook } from './types';

export const useLoadingComponent: LoadingComponentHook = (_props, _ref) => {
  const loadingRef = React.useRef<HTMLDivElement>(null);
  const resolvedRef = (_ref || loadingRef) as React.RefObject<HTMLDivElement>;

  return { props: _props, ref: resolvedRef };
};

