import sysFunctions from '@/utils/functions';

import type { DrawerCollapseProps } from './types';

export const validateDrawerCollapseProps = (props: DrawerCollapseProps): boolean => {
  if (!props.children) {
    sysFunctions.devLogError('Missing required prop (children)');
    return false;
  }

  return true;
};
