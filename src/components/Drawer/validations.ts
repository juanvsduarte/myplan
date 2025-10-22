import type { DrawerProps } from './types';

export const validateDrawerProps = (props: DrawerProps): boolean => {
  return !!props?.children;
};
