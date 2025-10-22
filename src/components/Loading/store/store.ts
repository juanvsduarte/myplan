import { create } from 'zustand';
import { devtools } from 'zustand/middleware';
import { immer } from 'zustand/middleware/immer';

import initialState from './initial';
import type { LoadingStore } from './types';

export const useLoadingStore = create<LoadingStore>()(
  devtools(
    immer((set) => ({
      ...initialState,
      setLoading: (isLoading: boolean) =>
        set((state) => {
          state.isGlobalLoading = isLoading;
        }),
    })),
    { name: 'loading-store' },
  ),
);
