import React from 'react';

import sysFunctions from '@/utils/functions';

import { IconView } from '../IconView';

import type { DropdownSelectProps, DropdownOption } from './types';

export const validateSelectProps = (props: DropdownSelectProps): boolean => {
  // Label
  if (props.label && typeof props.label !== 'string') {
    sysFunctions.devLogError('The "label" prop must be a string.');
    return false;
  }

  // State
  if (!props.state || typeof props.state !== 'object') {
    sysFunctions.devLogError('The "state" prop is required and must be an object.');
    return false;
  }

  if (typeof props.state.error !== 'boolean') {
    sysFunctions.devLogError('The "state.error" must be a boolean.');
    return false;
  }

  if (props.state.feedback && typeof props.state.feedback !== 'string') {
    sysFunctions.devLogError('The "state.feedback" must be a string.');
    return false;
  }

  // Prepend
  if (
    props.prepend &&
    (!React.isValidElement(props.prepend) ||
      props.prepend.type.displayName !== IconView.displayName)
  ) {
    sysFunctions.devLogError('The "prepend" prop must be an IconView component.');
    return false;
  }

  // Append
  if (
    props.append &&
    (!React.isValidElement(props.append) || props.append.type.displayName !== IconView.displayName)
  ) {
    sysFunctions.devLogError('The "append" prop must be an IconView component.');
    return false;
  }

  // Placeholder
  if (props.placeholder && typeof props.placeholder !== 'string') {
    sysFunctions.devLogError('The "placeholder" prop must be a string.');
    return false;
  }

  // Options
  if (!props.options || !Array.isArray(props.options)) {
    sysFunctions.devLogError('The "options" prop is required and must be an array.');
    return false;
  }

  props.options.forEach((opt: DropdownOption, index: number) => {
    if (!opt.id && opt.id !== 0) {
      sysFunctions.devLogError(`Option at index ${index} is missing required "id".`);
    }
    if (typeof opt.text !== 'string') {
      sysFunctions.devLogError(
        `Option at index ${index} must have a "text" property of type string.`,
      );
    }
  });

  // selectedOption
  if (props.selectedOption && typeof props.selectedOption !== 'object') {
    sysFunctions.devLogError('The "selectedOption" prop must be an object.');
    return false;
  }

  // onSelect
  if (props.onSelect && typeof props.onSelect !== 'function') {
    sysFunctions.devLogError('The "onSelect" prop must be a function.');
    return false;
  }

  return true;
};
