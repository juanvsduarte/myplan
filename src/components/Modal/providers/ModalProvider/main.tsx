import React from 'react';

import { ModalArea } from '../../_parts/ModalArea';

import type { ModalProviderProps } from './types';

const ModalProvider: React.FC<ModalProviderProps> = ({ children }) => {
  return (
    <>
      {children}
      <ModalArea />
    </>
  );
};

ModalProvider.displayName = 'ModalProvider';
export default ModalProvider;
