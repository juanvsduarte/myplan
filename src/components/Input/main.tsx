import React from 'react';

import classNames from 'classnames';

import './styles.scss';
import type { InputProps } from './types';
import { validateInputProps } from './validations';

const Input = React.forwardRef<HTMLDivElement, InputProps>((props, ref) => {
  if (!validateInputProps(props)) return null;

  return (
    <div
      ref={ref}
      className={classNames(
        'ui-input-component__wrapper',
        props.disabled && '--disabled',
        props.state.error && '--error',
      )}
    >
      {props.label && <label className="ui-input-component__label">{props.label}</label>}

      <div className="ui-input-component__field">
        {props.prepend && <span className="ui-input-component__prepend">{props.prepend}</span>}

        <input
          name={props.name}
          type={props.type}
          value={props.value}
          placeholder={props.placeholder}
          onChange={props.onChange}
          disabled={props.disabled}
          {...props.nativeInputProps}
          className={classNames('ui-input-component__input', props.nativeInputProps?.className)}
        />

        {props.append && <span className="ui-input-component__append">{props.append}</span>}
      </div>

      {props.state.error && props.state.feedback && (
        <div className="ui-input-component__feedback">{props.state.feedback}</div>
      )}
    </div>
  );
});

Input.displayName = 'Input';
export default Input;
