import React from 'react';

import type { IconName } from '../IconView/constants';

export type DrawerProps = {
  open: boolean;
  onClose: () => void;
  children: React.ReactNode;
  footerContent?: React.ReactNode | React.ReactNode[];
  iconName?: IconName;
  position?: 'left' | 'right';
  width?: '50' | '100' | '407' | string;
  className?: string;
  title?: string;
  headerSeparator?: boolean;
  overlay?: boolean;
  nativeDivProps?: React.HTMLAttributes<HTMLDivElement>;
};

export type DrawerComponentHook = (
  props: DrawerProps,
  ref?: React.Ref<HTMLDivElement>,
) => {
  props: DrawerProps;
};
