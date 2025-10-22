import React from 'react';

import {
  Tooltip as RadixTooltip,
  TooltipPortal as RadixTooltipPortal,
  TooltipTrigger as RadixTooltipTrigger,
  TooltipProvider,
} from '@radix-ui/react-tooltip';
import classNames from 'classnames';

import { useTooltipComponent } from './hooks';
import './styles.scss';
import type { TooltipProps } from './types';
import { validateTooltipProps } from './validations';

const Tooltip = React.forwardRef<HTMLDivElement, TooltipProps>((_props, _ref) => {
  if (!validateTooltipProps(_props)) return null;

  const { props, content } = useTooltipComponent(_props, _ref);

  return (
    <TooltipProvider>
      <RadixTooltip>
        <RadixTooltipTrigger
          {...props.triggerProps}
          className={classNames('ui-tooltip-component__trigger', props.triggerProps?.className)}
        >
          {props.children}
        </RadixTooltipTrigger>

        {!!props.portalProps?.container && (
          <RadixTooltipPortal container={props.portalProps.container}>{content}</RadixTooltipPortal>
        )}

        {!props.portalProps?.container && content}
      </RadixTooltip>
    </TooltipProvider>
  );
});

Tooltip.displayName = 'Tooltip';

export default Tooltip;
