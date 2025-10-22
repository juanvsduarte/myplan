import React from 'react';

import sysFunctions from '@/utils/functions';

import { IconView } from '../IconView';

import type { InputProps } from './types';

export const validateInputProps = (props: InputProps): boolean => {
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

  // Type
  if (props.type && typeof props.type !== 'string') {
    sysFunctions.devLogError('The "type" prop must be a string.');
    return false;
  }

  // Placeholder
  if (props.placeholder && typeof props.placeholder !== 'string') {
    sysFunctions.devLogError('The "placeholder" prop must be a string.');
    return false;
  }

  // onChange
  if (props.onChange && typeof props.onChange !== 'function') {
    sysFunctions.devLogError('The "onChange" prop must be a function.');
    return false;
  }

  return true;
};
