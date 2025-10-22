import React from 'react';

import sysFormats from '@/utils/formats';
import { PopoverContent as RadixPopoverContent } from '@radix-ui/react-popover';
import classNames from 'classnames';

import type { PopoverComponentHook, PopoverProps } from './types';

export const usePopoverComponent: PopoverComponentHook = (_props, _ref) => {
  const props = sysFormats.combineProps<PopoverProps>({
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
    <RadixPopoverContent
      {...props.contentProps}
      ref={resolvedRef}
      className={classNames('ui-popover-component__content', props.contentProps?.className)}
    >
      {props.content}
    </RadixPopoverContent>
  );

  return { props, content };
};
