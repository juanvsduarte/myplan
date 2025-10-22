import type { ModalProps } from '../types';

export type ModalItem = {
  id: string;
} & ModalProps;

export type ModalState = {
  modalList: ModalItem[];
};

export type ModalActions = {
  addModal: (modal: Omit<ModalItem, 'id'>) => void;
  removeModal: (params: { id: string }) => void;
  clearModals: () => void;
};

export type ModalStore = ModalState & ModalActions;
