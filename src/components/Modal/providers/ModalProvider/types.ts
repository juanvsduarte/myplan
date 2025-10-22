import type { ModalItem } from '../../store';

export type ModalProviderProps = {
  children: React.ReactNode | React.ReactNode[];
};

export type ModalHook = () => {
  showModal: (modal: Omit<ModalItem, 'id'>) => void;
  clearAllModals: () => void;
};
