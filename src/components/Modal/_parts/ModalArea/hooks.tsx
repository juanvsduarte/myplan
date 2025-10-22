import React from 'react';

import sysFunctions from '@/utils/functions';
import { createRoot } from 'react-dom/client';
import type { Root } from 'react-dom/client';

import Modal from '../../main';
import { useModalStore, type ModalItem } from '../../store';

import type { ModalAreaComponentHook } from './types';

const CLOSE_ANIMATION_DURATION = 150;

export const useModalAreaComponent: ModalAreaComponentHook = () => {
  const { modalList, removeModal } = useModalStore();

  const modalAreaRef = React.useRef<HTMLDivElement>(null);
  const modalBackdropRef = React.useRef<HTMLDivElement>(null);
  const roots = React.useRef<Record<string, Root>>({});
  const previousModalListLength = React.useRef<number>(0);

  const handleModalResourcesCleanup = (id: string, modalElement: HTMLElement) => {
    const performCleanup = () => {
      if (roots.current[id]) {
        try {
          roots.current[id].unmount();
        } catch (error) {
          sysFunctions.devLogWarn(`Error unmounting modal root: ${error}`);
        }
        delete roots.current[id];
      }

      if (modalElement.parentNode) {
        modalElement.remove();
      }
    };

    sysFunctions.executeWithIdleCallback(performCleanup);
  };

  const addExitAnimationToBackdrop = () => {
    modalAreaRef.current?.classList?.add('ui-modal-area__wrapper--exiting');
  };

  const addExitAnimationToModal = (modalElement: HTMLElement) => {
    modalElement.classList.add('ui-modal-area__item--exiting');
  };

  const shouldRemoveModalArea = (currentLength: number, newLength: number) => {
    return currentLength === 0 && newLength === 0;
  };

  const handleRemoveModalAreaAndBackdrop = () => {
    if (!shouldRemoveModalArea(previousModalListLength.current, modalList.length)) return;

    modalAreaRef.current?.remove();
    modalAreaRef.current = null;
    modalBackdropRef.current = null;
  };

  const handleModalNodeRemoval = React.useCallback(
    (id: string, lastNode: boolean = false) => {
      const modalElement = document.getElementById(id);
      if (!modalElement) return;

      sysFunctions.executeWithAnimationFrame(() => addExitAnimationToModal(modalElement));
      if (lastNode) sysFunctions.executeWithAnimationFrame(addExitAnimationToBackdrop);

      sysFunctions.executeWithAnimationFrame(() => {
        setTimeout(() => {
          removeModal({ id });
          handleModalResourcesCleanup(id, modalElement);
          handleRemoveModalAreaAndBackdrop();
        }, CLOSE_ANIMATION_DURATION);
      });
    },
    [removeModal],
  );

  const handleAllModalElementsClear = () => {
    const currentContainer = modalAreaRef.current;
    if (!currentContainer) return;

    const activeModalIds = Object.keys(roots.current);

    activeModalIds.forEach((modalId, index) => {
      handleModalNodeRemoval(modalId, index === activeModalIds.length - 1);
    });
  };

  const handleModalClose = React.useCallback(
    (modal: ModalItem) => {
      handleModalNodeRemoval(modal.id);

      if (!useModalStore.getState().modalList.length) {
        modalAreaRef.current?.remove();
        modalAreaRef.current = null;
      }

      modal.onClose?.();
    },
    [handleModalNodeRemoval],
  );

  const createModalBackdrop = () => {
    if (modalBackdropRef.current) return null;

    const backdrop = document.createElement('div');
    backdrop.className = 'ui-modal-area__backdrop';
    modalBackdropRef.current = backdrop;

    return backdrop;
  };

  const createModalContainer = (modal: ModalItem) => {
    const container = document.createElement('div');
    container.id = modal.id;
    container.className = 'ui-modal-area__item';
    return container;
  };

  const createModalArea = () => {
    if (modalAreaRef.current) return;

    const area = document.createElement('div');
    area.id = 'ui-modal-area';
    area.className = 'ui-modal-area__wrapper';
    document.body?.appendChild(area);
    modalAreaRef.current = area;
  };

  const insertBackdropIntoArea = (
    parentContainer: HTMLElement,
    modalBackdrop: HTMLElement | null,
  ) => {
    if (!modalBackdrop) return;
    parentContainer.appendChild(modalBackdrop);
  };

  const insertModalIntoContainer = (parentContainer: HTMLElement, modalContainer: HTMLElement) => {
    parentContainer.appendChild(modalContainer);
  };

  const renderModalContent = (container: HTMLElement, modal: ModalItem) => {
    if (!container || !modal) return;

    const root = createRoot(container);
    roots.current[modal.id] = root;

    root.render(
      <Modal
        key={modal.id}
        variant={modal.variant}
        title={modal.title}
        children={modal.children}
        footerContent={modal.footerContent}
        onClose={() => handleModalClose(modal)}
      />,
    );
  };

  const addVisibleAnimationToModal = (container: HTMLElement) => {
    container.classList.add('ui-modal-area__item--visible');
  };

  const handleNewModalCreationAndRender = React.useCallback(async (modal: ModalItem) => {
    sysFunctions.executeWithAnimationFrame(() => {
      createModalArea();

      if (!modalAreaRef.current) {
        sysFunctions.devLogWarn('Modal area not found. Cannot render modal.');
        return;
      }

      const modalBackdrop = createModalBackdrop();
      insertBackdropIntoArea(modalAreaRef.current!, modalBackdrop);

      const modalContainer = createModalContainer(modal);
      insertModalIntoContainer(modalAreaRef.current!, modalContainer);
      renderModalContent(modalContainer, modal);

      sysFunctions.executeWithAnimationFrame(() => {
        addVisibleAnimationToModal(modalContainer);
      });
    });
  }, []);

  const getNewModalsToRender = (modalList: ModalItem[]) => {
    return modalList.filter((item: ModalItem) => !document.getElementById(item.id));
  };

  const handleRemovedModalsCleanup = () => {
    const removedModalIds = Object.keys(roots.current).filter(
      (id) => !modalList.some((modal) => modal.id === id),
    );

    removedModalIds.forEach((id) => {
      const modalElement = document.getElementById(id);
      if (modalElement && roots.current[id]) {
        handleModalResourcesCleanup(id, modalElement);
      }
    });
  };

  const handleAllResourcesCleanupOnUnmount = () => {
    const cleanupAllRoots = () => {
      Object.values(roots.current).forEach((root) => {
        try {
          root.unmount();
        } catch (error) {
          sysFunctions.devLogWarn(`Error unmounting modal root on cleanup: ${error}`);
        }
      });
    };

    sysFunctions.executeWithIdleCallback(cleanupAllRoots);
  };

  const shouldClearAllModals = (currentLength: number, newLength: number) => {
    return currentLength > 0 && newLength === 0;
  };

  const updatePreviousModalLength = () => {
    previousModalListLength.current = modalList.length;
  };

  const handleModalListEmptyState = () => {
    handleAllModalElementsClear();
    previousModalListLength.current = 0;
  };

  const processNewModals = () => {
    const newModals = getNewModalsToRender(modalList);
    newModals.forEach((modal) => {
      handleNewModalCreationAndRender(modal);
    });
  };

  React.useEffect(() => {
    if (!document?.body) return;

    if (shouldClearAllModals(previousModalListLength.current, modalList.length)) {
      handleModalListEmptyState();
      return;
    }

    updatePreviousModalLength();
    processNewModals();
    handleRemovedModalsCleanup();
  }, [modalList, modalAreaRef]);

  React.useEffect(() => {
    return handleAllResourcesCleanupOnUnmount;
  }, []);

  return null;
};
