import sysFunctions from '@/utils/functions';

import type { ModalProps } from './types';

export const validateModalProps = (props: ModalProps): boolean => {
  if (!props.variant) {
    sysFunctions.devLogError('Missing required props (variant)');
    return false;
  }

  return true;
};
