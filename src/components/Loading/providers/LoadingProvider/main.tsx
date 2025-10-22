import React from 'react';

import { LoadingArea } from '../../_parts/LoadingArea';

import type { LoadingProviderProps } from './types';

const LoadingProvider: React.FC<LoadingProviderProps> = ({ children }) => {
  return (
    <>
      {children}
      <LoadingArea />
    </>
  );
};

LoadingProvider.displayName = 'LoadingProvider';
export default LoadingProvider;
