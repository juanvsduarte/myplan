import React from 'react';

import sysFormats from '@/utils/formats';

import type { SwitchComponentHook, SwitchProps } from './types';

export const useSwitchComponent: SwitchComponentHook = (_props, _ref) => {
  const switchRef = React.useRef<HTMLDivElement>(null);
  const resolvedRef = (_ref || switchRef) as React.RefObject<HTMLDivElement>;

  const props = sysFormats.combineProps<SwitchProps>({
    defaultProps: {
      checked: false,
      disabled: false,
    },
    props: _props,
  });

  return { props, ref: resolvedRef };
};
