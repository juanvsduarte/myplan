import sysFormats from '@/utils/formats';

import type { DrawerComponentHook, DrawerProps } from './types';

export const useDrawerComponent: DrawerComponentHook = (_props, _ref) => {
  const props = sysFormats.combineProps<DrawerProps>({
    defaultProps: {
      position: 'right',
      width: '407',
      headerSeparator: false,
    },
    props: _props,
  });

  return { props };
};
