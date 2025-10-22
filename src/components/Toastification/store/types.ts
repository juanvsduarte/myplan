export type ToastItem = {
  id: string;
  variant: 'success' | 'error' | 'info' | 'warning';
  title?: string;
  description?: string;
  duration?: number;
  closeButton?: () => void;
};

export type ToastState = {
  toastList: ToastItem[];
};

export type ToastActions = {
  addToast: (toast: Omit<ToastItem, 'id'>) => void;
  removeToast: (params: { id: string }) => void;
  clearToasts: () => void;
};

export type ToastStore = ToastState & ToastActions;
