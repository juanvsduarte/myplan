import type React from 'react';

export type CardCollapseProps = {
  title: string;
  children: React.ReactNode | React.ReactNode[];
  headerContent?: React.ReactNode | React.ReactNode[];
  open?: boolean;
  full?: boolean;
  onOpenChange?: (open: boolean) => void;
  nativeDivProps?: Omit<React.HTMLAttributes<HTMLDivElement>, 'onClick'>;
};

export type CardCollapseComponentHook = (
  props: CardCollapseProps,
  ref: React.ForwardedRef<HTMLDivElement>,
) => {
  props: CardCollapseProps;
  ref: React.RefObject<HTMLDivElement | null>;
  handleToggle: () => void;
};
