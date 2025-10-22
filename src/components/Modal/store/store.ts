import type { WritableDraft } from 'immer';
import { create } from 'zustand';
import { devtools } from 'zustand/middleware';
import { immer } from 'zustand/middleware/immer';

import initialState from './initial';
import type { ModalItem, ModalStore } from './types';

export const useModalStore = create<ModalStore>()(
  devtools(
    immer((set) => ({
      ...initialState,
      addModal: (modal) =>
        set((state) => {
          const id = `modal-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;

          state.modalList.push({ ...modal, id } as WritableDraft<ModalItem>);
        }),
      removeModal: ({ id }) =>
        set((state) => {
          state.modalList = state.modalList.filter((modal) => modal.id !== id);
        }),
      clearModals: () =>
        set((state) => {
          state.modalList = [];
        }),
    })),
    { name: 'modal-store' },
  ),
);
