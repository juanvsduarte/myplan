import React from 'react';

import sysFormats from '@/utils/formats';

import type { CardCollapseComponentHook, CardCollapseProps } from './types';

export const useCardCollapseComponent: CardCollapseComponentHook = (_props, _ref) => {
  const cardCollapseRef = React.useRef<HTMLDivElement>(null);
  const resolvedRef = (_ref || cardCollapseRef) as React.RefObject<HTMLDivElement>;

  const props = sysFormats.combineProps<CardCollapseProps>({
    defaultProps: {
      open: true,
    },
    props: _props,
  });

  const handleToggle = () => {
    props.onOpenChange?.(!props.open);
  };

  return { props: _props, ref: resolvedRef, handleToggle };
};
