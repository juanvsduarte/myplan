import { create } from 'zustand';
import { devtools } from 'zustand/middleware';
import { immer } from 'zustand/middleware/immer';

import initialState from './initial';
import type { ToastStore } from './types';

export const useToastStore = create<ToastStore>()(
  devtools(
    immer((set) => ({
      ...initialState,
      addToast: (toast) =>
        set((state) => {
          const id = `toast-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;
          state.toastList.push({ ...toast, id });
        }),
      removeToast: ({ id }) =>
        set((state) => {
          state.toastList = state.toastList.filter((toast) => toast.id !== id);
        }),
      clearToasts: () =>
        set((state) => {
          state.toastList = [];
        }),
    })),
    { name: 'toast-store' },
  ),
);
