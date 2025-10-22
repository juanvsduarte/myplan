import React from 'react';

import sysFormats from '@/utils/formats';

import { IconView, type IconViewProps } from '../IconView';

import type { ToastificationComponentHook, ToastificationProps } from './types';

export const useToastificationComponent: ToastificationComponentHook = (_props, _ref) => {
  const toastificationRef = React.useRef<HTMLDivElement>(null);
  const resolvedRef = (_ref || toastificationRef) as React.RefObject<HTMLDivElement>;

  const props = sysFormats.combineProps<ToastificationProps>({
    defaultProps: {
      variant: 'success',
    },
    props: _props,
  });

  const handleIcon = () => {
    const initialProps = {
      nativeSvgProps: {
        className: 'ui-toastication-component__icon',
      },
      library: 'outline',
    } as Omit<IconViewProps, 'name'>;

    if (props.variant === 'success')
      return (
        <IconView
          {...initialProps}
          name="circle-check"
        />
      );

    if (props.variant === 'error')
      return (
        <IconView
          {...initialProps}
          name="circle-wrong"
        />
      );

    if (props.variant === 'warning')
      return (
        <IconView
          {...initialProps}
          name="alert"
        />
      );

    if (props.variant === 'info')
      return (
        <IconView
          {...initialProps}
          name="circle-info"
        />
      );

    return (
      <IconView
        {...initialProps}
        name="circle-check"
      />
    );
  };

  return { props, ref: resolvedRef, handleIcon };
};
