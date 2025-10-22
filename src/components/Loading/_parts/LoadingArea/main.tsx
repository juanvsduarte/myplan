import React from 'react';

import { useLoadingAreaComponent } from './hooks';
import './styles.scss';

const LoadingArea: React.FC = () => {
  useLoadingAreaComponent();

  return null;
};

LoadingArea.displayName = 'LoadingArea';
export default LoadingArea;
