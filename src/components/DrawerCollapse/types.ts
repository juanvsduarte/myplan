import type React from 'react';

export interface DrawerCollapseProps {
  children: React.ReactNode | React.ReactNode[];
  title?: string;
  open?: boolean;
  full?: boolean;
  onOpenChange?: (opened: boolean) => void;
  nativeDivProps?: React.HTMLAttributes<HTMLDivElement>;
}

export type DrawerCollapseComponentHook = (
  props: DrawerCollapseProps,
  ref?: React.Ref<HTMLDivElement>,
) => {
  props: DrawerCollapseProps;
  ref: React.RefObject<HTMLDivElement>;
  handleToggle: () => void;
};
