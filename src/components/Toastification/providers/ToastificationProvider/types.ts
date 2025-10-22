import type React from 'react';

import type { ToastItem } from '../../store';

export type ToastificationProviderProps = {
  children: React.ReactNode | React.ReactNode[];
};

export type ToastificationHook = () => {
  showToast: (toast: Omit<ToastItem, 'id'>) => void;
  clearAllToasts: () => void;
};
