import React from 'react';

import classNames from 'classnames';

import { type IconViewProps } from '../IconView';

import './styles.scss';
import type { ButtonProps } from './types';
import { validateButtonProps } from './validations';

const Button = React.forwardRef<HTMLButtonElement, ButtonProps>((props, ref) => {
  if (!validateButtonProps(props)) return null;

  return (
    <button
      {...props.nativeButtonProps}
      onClick={props.onClick}
      ref={ref}
      className={classNames(
        'ui-button-component__wrapper',
        props.scheme && `--scheme-${props.scheme}`,
        props.variant && `--variant-${props.variant}`,
        !props.disabled && props.color && `--color-${props.color}`,
        props.size && `--size-${props.size}`,
        !!props.icon && `--icon`,
        props.full && '--full',
        props.nativeButtonProps?.className,
      )}
    >
      {!!props.prepend && !props.icon && (
        <span className="ui-button-component__prepend">{props.prepend}</span>
      )}

      {!!props.label && !props.icon && (
        <span className="ui-button-component__label">{props.label}</span>
      )}

      {!!props.append && !props.icon && (
        <span className="ui-button-component__append">{props.append}</span>
      )}

      {!!props.icon && (
        <span className="ui-button-component__icon-wrapper">
          {React.cloneElement(
            props.icon as React.ReactElement<
              IconViewProps,
              React.JSXElementConstructor<IconViewProps>
            >,
            {
              nativeSvgProps: {
                className: classNames(
                  'ui-button-component__icon-svg',
                  props.icon?.props?.nativeSvgProps?.className,
                ),
              },
            },
          )}
        </span>
      )}
    </button>
  );
});

Button.displayName = 'Button';
export default Button;
