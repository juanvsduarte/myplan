import React from 'react';

import './styles.scss';

import classNames from 'classnames';

import { Button } from '../Button';
import { IconView } from '../IconView';

import { useDrawerComponent } from './hooks';
import type { DrawerProps } from './types';
import { validateDrawerProps } from './validations';

const Drawer = React.forwardRef<HTMLDivElement, DrawerProps>((_props, _ref) => {
  if (!validateDrawerProps(_props)) return null;

  const { props } = useDrawerComponent(_props, _ref);
  const itemRef = React.useRef<HTMLDivElement>(null);
  const resolvedRef = (_ref || itemRef) as React.RefObject<HTMLDivElement>;

  // Animate enter/exit: keep mounted while closing and toggle active class
  const [isVisible, setIsVisible] = React.useState(Boolean(props.open));
  const [isActive, setIsActive] = React.useState(false);

  React.useEffect(() => {
    if (props.open) {
      // Ensure initial state before activating
      setIsVisible(true);
      setIsActive(false);
      // Wait a frame, force reflow, then activate to guarantee transition
      requestAnimationFrame(() => {
        const node = resolvedRef.current;
        // Force layout to flush styles so transition triggers reliably
        if (node) void node.getBoundingClientRect();
        requestAnimationFrame(() => setIsActive(true));
      });
    } else {
      // Begin exit animation
      setIsActive(false);
      const timeout = setTimeout(() => setIsVisible(false), 300);
      return () => clearTimeout(timeout);
    }
  }, [props.open]);

  return (
    <>
      {isVisible && (
        <div
          {...props.nativeDivProps}
          className="ui-drawer-component"
        >
          {props.overlay && (
            <div className={classNames('ui-drawer-component__overlay', { '--active': isActive })} />
          )}

          <div
            ref={resolvedRef}
            className={classNames(
              'ui-drawer-component__content',
              `ui-drawer-component__content--${props.position}`,
              `ui-drawer-component__content--${props.width}`,
              { '--remove-shadow': !props.overlay, '--active': isActive },
              props.className,
            )}
          >
            <div className="ui-drawer-component__header">
              {props.title && (
                <div className="ui-drawer-component__header-title">{props.title}</div>
              )}
              {props.iconName && (
                <Button
                  icon={
                    <IconView
                      name={props.iconName}
                      library="outline"
                    />
                  }
                  scheme="square"
                  variant="outline"
                  color="default"
                  size="xs"
                  nativeButtonProps={{ className: 'ui-drawer-component__header-button' }}
                  onClick={props.onClose}
                />
              )}
            </div>
            <div className="ui-drawer-component__header-separator"></div>
            <div className="ui-drawer-component__body">{props.children}</div>
            {!!props.footerContent && (
              <div className="ui-drawer-component__footer">{props.footerContent}</div>
            )}
          </div>
        </div>
      )}
    </>
  );
});

Drawer.displayName = 'Drawer';
export default Drawer;
