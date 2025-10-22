import React from 'react';

import classNames from 'classnames';

import { IconView } from '../IconView';

import { useDrawerCollapseComponent } from './hooks';
import './styles.scss';
import type { DrawerCollapseProps } from './types';
import { validateDrawerCollapseProps } from './validations';

const DrawerCollapse = React.forwardRef<HTMLDivElement, DrawerCollapseProps>((_props, _ref) => {
  if (!validateDrawerCollapseProps(_props)) return null;

  const { props, ref, handleToggle } = useDrawerCollapseComponent(_props, _ref);

  return (
    <div
      ref={ref}
      {...props.nativeDivProps}
      className={classNames(
        'ui-drawer-collapse-component',
        {
          'ui-drawer-collapse-component--expanded': !!props.open,
          'ui-drawer-collapse-component--collapsed': !props.open,
          'ui-drawer-collapse-component--full': !!props.full,
        },
        props.nativeDivProps?.className,
      )}
    >
      <div
        className="ui-drawer-collapse-component__header"
        onClick={handleToggle}
      >
        {!!props.title && (
          <span className="ui-drawer-collapse-component__header-title">{props.title}</span>
        )}

        <div className="ui-drawer-collapse-component__header-toggle-icon-wrapper">
          <IconView
            library="outline"
            name="arrow-right"
            nativeSvgProps={{
              className: 'ui-drawer-collapse-component__header-toggle-icon',
            }}
          />
        </div>
      </div>

      {!!props.children && (
        <div className="ui-drawer-collapse-component__content">{props.children}</div>
      )}
    </div>
  );
});

DrawerCollapse.displayName = 'DrawerCollapse';
export default DrawerCollapse;
