import sysFunctions from '@/utils/functions';

import type { PopoverProps } from './types';

export const validatePopoverProps = (props: PopoverProps): boolean => {
  if (!props.children) {
    sysFunctions.devLogError('Missing required props (children)');
    return false;
  }

  return true;
};
