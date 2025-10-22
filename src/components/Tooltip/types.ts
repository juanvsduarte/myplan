import type React from 'react';
import type { JSX } from 'react';

import type {
  TooltipContentProps,
  TooltipPortalProps,
  TooltipTriggerProps,
} from '@radix-ui/react-tooltip';

type AllowedChild = React.ReactElement<'Teste', 'Teste'>;

export type TooltipProps = {
  children: AllowedChild | AllowedChild[];
  content: React.ReactNode | React.ReactNode[];
  triggerProps?: TooltipTriggerProps;
  contentProps?: TooltipContentProps;
  portalProps?: TooltipPortalProps;
};

export type TooltipComponentHook = (
  props: TooltipProps,
  ref: React.ForwardedRef<HTMLDivElement>,
) => {
  props: TooltipProps;
  content: JSX.Element;
};
