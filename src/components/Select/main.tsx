import React from 'react';

import * as DropdownMenu from '@radix-ui/react-dropdown-menu';
import classNames from 'classnames';

import './styles.scss';
import type { DropdownSelectProps, DropdownOption } from './types';
import { validateSelectProps } from './validations';

import { IconView } from '../IconView';

const DropdownSelect = React.forwardRef<HTMLDivElement, DropdownSelectProps>((props, ref) => {
  if (!validateSelectProps(props)) return null;

  return (
    <div
      ref={ref}
      className={classNames(
        'ui-dropdown-component__wrapper',
        props.disabled && '--disabled',
        props.state.error && '--error',
      )}
    >
      {props.label && <label className="ui-dropdown-component__label">{props.label}</label>}

      <DropdownMenu.Root
        onOpenChange={props.onOpenChange}
        open={props.open}
      >
        <DropdownMenu.Trigger
          asChild
          disabled={props.disabled}
        >
          <div
            className={classNames('ui-dropdown-component__field', props.disabled && '--disabled')}
          >
            {props.prepend && (
              <span className="ui-dropdown-component__prepend">{props.prepend}</span>
            )}

            <div className="ui-dropdown-component__input">
              {props.selectedOption ? props.selectedOption.text : props.placeholder}
            </div>

            {props.append && <span className="ui-dropdown-component__append">{props.append}</span>}
            <div className="ui-dropdown-component__icon">
              <IconView
                name="arrow-down-large-dark"
                library="icons"
                nativeSvgProps={{ className: 'ui-dropdown-component__icon-svg', width: 14, height: 10 }}
              />
            </div>
          </div>
        </DropdownMenu.Trigger>

        <DropdownMenu.Content
          className="ui-dropdown-component__content"
          side={props.side}
          sideOffset={props.sideOffset}
          align={props.align}
          alignOffset={props.alignOffset}
        >
          <div className="ui-dropdown-component__list">
            {props.options?.map((option: DropdownOption) => (
              <DropdownMenu.Item
                key={option.id}
                onSelect={() => props.onSelect?.(option)}
                className={classNames(
                  'ui-dropdown-component__item',
                  props.selectedOption?.id === option.id && '--selected',
                )}
              >
                {props.prepend && (
                  <span className="ui-dropdown-component__prepend">{props.prepend}</span>
                )}

                <span className="ui-dropdown-component__text">{option.text}</span>

                {props.append && (
                  <span className="ui-dropdown-component__append">{props.append}</span>
                )}

                {props.selectedOption?.id === option.id && (
                  <div
                    className="ui-dropdown-component__item-clear"
                    onClick={(e) => {
                      e.stopPropagation();
                      props.onSelect?.(null);
                    }}
                  >
                    <IconView
                      name={'circle-wrong'}
                      library="outline"
                    />
                  </div>
                )}
              </DropdownMenu.Item>
            ))}
          </div>
        </DropdownMenu.Content>
      </DropdownMenu.Root>

      {props.state.error && props.state.feedback && (
        <div className="ui-dropdown-component__feedback">{props.state.feedback}</div>
      )}
    </div>
  );
});

DropdownSelect.displayName = 'DropdownSelect';
export default DropdownSelect;
