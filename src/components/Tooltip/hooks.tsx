import React from 'react';

import sysFormats from '@/utils/formats';
import { TooltipContent as RadixTooltipContent } from '@radix-ui/react-tooltip';
import classNames from 'classnames';

import type { TooltipComponentHook, TooltipProps } from './types';

export const useTooltipComponent: TooltipComponentHook = (_props, _ref) => {
  const props = sysFormats.combineProps<TooltipProps>({
    defaultProps: {
      triggerProps: {
        asChild: true,
      },
      portalProps: {
        container: document?.body,
      },
      contentProps: {
        sideOffset: 5,
      },
    },
    props: _props,
  });

  const itemRef = React.useRef<HTMLDivElement>(null);
  const resolvedRef = (_ref || itemRef) as React.RefObject<HTMLDivElement>;

  const content = (
    <RadixTooltipContent
      {...props.contentProps}
      ref={resolvedRef}
      className={classNames('ui-tooltip-component__content', props.contentProps?.className)}
    >
      {props.content}
    </RadixTooltipContent>
  );

  return { props, content };
};
