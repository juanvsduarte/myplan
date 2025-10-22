import React from 'react';

import sysFormats from '@/utils/formats';

import type { DrawerCollapseComponentHook, DrawerCollapseProps } from './types';

export const useDrawerCollapseComponent: DrawerCollapseComponentHook = (_props, _ref) => {
  const drawerCollapseRef = React.useRef<HTMLDivElement>(null);
  const resolvedRef = (_ref || drawerCollapseRef) as React.RefObject<HTMLDivElement>;

  const props = sysFormats.combineProps<DrawerCollapseProps>({
    defaultProps: {
      open: true,
      full: false,
    },
    props: _props,
  });

  const handleToggle = () => {
    props.onOpenChange?.(!props.open);
  };

  return { props: _props, ref: resolvedRef, handleToggle };
};
