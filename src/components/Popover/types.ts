// import type React from 'react';

import type React from 'react';
import type { JSX } from 'react';

import type {
  PopoverContentProps,
  PopoverPortalProps,
  PopoverTriggerProps,
} from '@radix-ui/react-popover';

type AllowedChild = React.ReactElement<'Teste', 'Teste'>;

export type PopoverProps = {
  children: AllowedChild | AllowedChild[];
  content: React.ReactNode | React.ReactNode[];
  triggerProps?: PopoverTriggerProps;
  contentProps?: PopoverContentProps;
  portalProps?: PopoverPortalProps;
};

export type PopoverComponentHook = (
  props: PopoverProps,
  ref: React.ForwardedRef<HTMLDivElement>,
) => {
  props: PopoverProps;
  content: JSX.Element;
};
