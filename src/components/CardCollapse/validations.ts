import sysFunctions from '@/utils/functions';

import type { CardCollapseProps } from './types';

export const validateCardCollapseProps = (props: CardCollapseProps): boolean => {
  if (!props.children) {
    sysFunctions.devLogError('Missing required prop (children)');
    return false;
  }

  return true;
};
