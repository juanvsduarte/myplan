import { useModalStore, type ModalItem } from '../../store';

import type { BackdropProps } from '../../types';

export const useModal = () => {
  const { addModal, clearModals } = useModalStore();

  const showModal = (modal: Omit<ModalItem, 'id'>) => {
    const modalWithDefaults: Omit<ModalItem, 'id'> = {
      ...modal,
      zIndex: modal?.zIndex?.toString() ? modal.zIndex + 3 : 1002,
      backdrop: {
        zIndex: (modal.backdrop as BackdropProps)?.zIndex?.toString()
          ? (modal.backdrop as BackdropProps).zIndex! + 2
          : 1001,
      },
      root: {
        zIndex: modal.root?.zIndex?.toString() ? modal.root.zIndex + 1 : 1000,
      },
    };

    addModal(modalWithDefaults);
  };

  const clearAllModals = () => {
    clearModals();
  };

  return {
    showModal,
    clearAllModals,
  };
};
