import React from 'react';

import classNames from 'classnames';

import { useSwitchComponent } from './hooks';
import './styles.scss';
import type { SwitchProps } from './types';

const Switch = React.forwardRef<HTMLInputElement, SwitchProps>((_props, _ref) => {
  const { props, ref } = useSwitchComponent(_props, _ref);

  return (
    <div
      ref={ref}
      className={classNames(
        'ui-switch-component__wrapper',
        props.size && `--size-${props.size}`,
        {
          '--checked': props.checked,
          '--disabled': props.disabled,
          '--reverse': props.reverse,
        },
        props.nativeInputProps?.className,
      )}
    >
      <label className="ui-switch-component__switch">
        <input
          {...props.nativeInputProps}
          name={props.name}
          type="checkbox"
          checked={props.checked}
          onChange={props.onChange}
          disabled={props.disabled}
          className={classNames('ui-switch-component__input', props.nativeInputProps?.className)}
        />
        <span className="ui-switch-component__slider">
          <span className="ui-switch-component__thumb" />
        </span>
      </label>

      {!!props.label && <label className="ui-switch-component__label">{props.label}</label>}
    </div>
  );
});

Switch.displayName = 'Switch';

export default Switch;
