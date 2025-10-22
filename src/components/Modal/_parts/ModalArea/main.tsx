import React from 'react';

import { useModalAreaComponent } from './hooks';
import './styles.scss';

const ModalArea: React.FC = () => {
  useModalAreaComponent();

  return null;
};

ModalArea.displayName = 'ModalArea';
export default ModalArea;
