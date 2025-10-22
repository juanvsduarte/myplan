import React from 'react';

import classNames from 'classnames';

import { Button } from '../Button';
import { IconView } from '../IconView';

import { useCardCollapseComponent } from './hooks';
import './styles.scss';
import type { CardCollapseProps } from './types';
import { validateCardCollapseProps } from './validations';

const CardCollapse = React.forwardRef<HTMLDivElement, CardCollapseProps>((_props, _ref) => {
  if (!validateCardCollapseProps(_props)) return null;

  const { props, ref, handleToggle } = useCardCollapseComponent(_props, _ref);

  return (
    <div
      ref={ref}
      {...props.nativeDivProps}
      className={classNames('ui-card-collapse-component', props.nativeDivProps?.className, {
        'ui-card-collapse-component--expanded': props.open,
        'ui-card-collapse-component--collapsed': !props.open,
        'ui-card-collapse-component--full': props.full,
      })}
    >
      <div className="ui-card-collapse-component__header">
        {props.title && (
          <div className="ui-card-collapse-component__header-title">{props.title}</div>
        )}
        <div className="ui-card-collapse-component__header-content">
          {props.headerContent}
          <div className="ui-card-collapse-component__header-toggle">
            <Button
              nativeButtonProps={{
                className: 'ui-card-collapse-component__header-toggle-button',
              }}
              icon={
                <IconView
                  name="arrow-down"
                  library="outline"
                  nativeSvgProps={{
                    className: 'ui-card-collapse-component__header-toggle-icon',
                  }}
                />
              }
              onClick={handleToggle}
              color="default"
              scheme="square"
              variant="outline"
              size="xs"
            />
          </div>
        </div>
      </div>
      {!!props.children && (
        <div className="ui-card-collapse-component__content">{props.children}</div>
      )}
    </div>
  );
});

CardCollapse.displayName = 'CardCollapse';
export default CardCollapse;
