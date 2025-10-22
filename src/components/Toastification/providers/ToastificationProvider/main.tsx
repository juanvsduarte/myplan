import React from 'react';

import ToastificationArea from '../../_parts/ToastificationArea/main';

import type { ToastificationProviderProps } from './types';

const ToastProvider: React.FC<ToastificationProviderProps> = ({ children }) => {
  return (
    <>
      {children}
      <ToastificationArea />
    </>
  );
};

ToastProvider.displayName = 'ToastProvider';
export default ToastProvider;
