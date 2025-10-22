import React from 'react';



import { useToastificationAreaComponent } from './hooks';
import './styles.scss';

const ToastificationArea: React.FC = () => {
  useToastificationAreaComponent();

  return null;
};

ToastificationArea.displayName = 'ToastificationArea';
export default ToastificationArea;
