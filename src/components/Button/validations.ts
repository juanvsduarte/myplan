import React from 'react';

import sysFunctions from '@/utils/functions';

import { IconView } from '../IconView';

import type { ButtonProps } from './types';

export const validateButtonProps = (props: ButtonProps): boolean => {
  if (!props.scheme || !props.variant || !props.size || !props.color) {
    sysFunctions.devLogError('Missing required props (scheme, variant, size, color)');
    return false;
  }

  if (
    props.prepend &&
    (!React.isValidElement(props.prepend) ||
      props.prepend.type.displayName !== IconView.displayName)
  ) {
    sysFunctions.devLogError('The "prepend" prop must be an IconView component.');
    return false;
  }

  if (
    props.append &&
    (!React.isValidElement(props.append) || props.append.type.displayName !== IconView.displayName)
  ) {
    sysFunctions.devLogError('The "append" prop must be an IconView component.');
    return false;
  }

  if (
    props.icon &&
    (!React.isValidElement(props.icon) || props.icon.type.displayName !== IconView.displayName)
  ) {
    sysFunctions.devLogError('The "icon" prop must be an IconView component.');
    return false;
  }

  return true;
};
