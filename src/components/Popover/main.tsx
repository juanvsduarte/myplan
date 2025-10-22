import React from 'react';


import {
  Popover as RadixPopover,
  PopoverPortal as RadixPopoverPortal,
  PopoverTrigger as RadixPopoverTrigger,
} from '@radix-ui/react-popover';
import classNames from 'classnames';

import { usePopoverComponent } from './hooks';
import './styles.scss';
import type { PopoverProps } from './types';
import { validatePopoverProps } from './validations';

const Popover = React.forwardRef<HTMLDivElement, PopoverProps>((_props, _ref) => {
  if (!validatePopoverProps(_props)) return null;

  const { props, content } = usePopoverComponent(_props, _ref);

  return (
    <RadixPopover>
      <RadixPopoverTrigger
        {...props.triggerProps}
        className={classNames('ui-popover-component__trigger', props.triggerProps?.className)}
      >
        {props.children}
      </RadixPopoverTrigger>

      {!!props.portalProps?.container && (
        <RadixPopoverPortal container={props.portalProps.container}>{content}</RadixPopoverPortal>
      )}

      {!props.portalProps?.container && content}
    </RadixPopover>
  );
});

Popover.displayName = 'Popover';

export default Popover;
