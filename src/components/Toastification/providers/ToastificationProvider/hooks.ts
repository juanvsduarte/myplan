import { useToastStore } from '@/components/Toastification/store';
import type { ToastItem } from '@/components/Toastification/store';

import type { ToastificationHook } from './types';

const DEFAULT_DURATION = 6000; // 6 segundos

export const useToastification: ToastificationHook = () => {
  const { addToast, clearToasts } = useToastStore();

  const showToast = (toast: Omit<ToastItem, 'id'>) => {
    // Se duration não for especificada, usa o padrão de 6000ms
    const toastWithDuration = {
      ...toast,
      duration: toast.duration ?? DEFAULT_DURATION,
    };

    addToast(toastWithDuration);
  };

  const clearAllToasts = () => {
    clearToasts();
  };

  return {
    showToast,
    clearAllToasts,
  };
};
