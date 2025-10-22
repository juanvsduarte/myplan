import React from 'react';

import sysFunctions from '@/utils/functions';
import { createRoot } from 'react-dom/client';

import Toastification from '../../main';
import { useToastStore, type ToastItem } from '../../store';

import type { ToastificationAreaComponentHook } from './types';

const CLOSE_TIMEOUT_DEFAULT = 6000;
const CLOSE_ANIMATION_DURATION = 500;

export const useToastificationAreaComponent: ToastificationAreaComponentHook = () => {
  const { toastList, removeToast } = useToastStore();

  const toastAreaRef = React.useRef<HTMLDivElement>(null);

  const timeouts = React.useRef<Record<string, NodeJS.Timeout>>({});
  const roots = React.useRef<Record<string, ReturnType<typeof createRoot>>>({});
  const previousToastListLength = React.useRef<number>(0);

  const handleToastResourcesCleanup = (id: string, toastElement: HTMLElement) => {
    const performCleanup = () => {
      if (roots.current[id]) {
        try {
          roots.current[id].unmount();
        } catch (error) {
          sysFunctions.devLogWarn(`Error unmounting toast root: ${error}`);
        }
        delete roots.current[id];
      }

      if (toastElement.parentNode) {
        toastElement.remove();
      }

      if (timeouts.current[id]) {
        clearTimeout(timeouts.current[id]);
        delete timeouts.current[id];
      }
    };

    sysFunctions.executeWithIdleCallback(performCleanup);
  };

  const addExitAnimationToToast = (toastElement: HTMLElement) => {
    sysFunctions.executeWithAnimationFrame(() => {
      toastElement.classList.add('ui-toast-item__container', '--exiting');
    });
  };

  const shouldRemoveToastArea = (currentLength: number, newLength: number) => {
    return currentLength === 0 && newLength === 0;
  };

  const handleRemoveToastArea = () => {
    if (!shouldRemoveToastArea(previousToastListLength.current, toastList.length)) return;

    toastAreaRef.current?.remove();
    toastAreaRef.current = null;
  };

  const handleToastNodeRemoval = React.useCallback((id: string) => {
    const toastElement = document.getElementById(id);
    if (!toastElement) return;

    addExitAnimationToToast(toastElement);

    sysFunctions.executeWithAnimationFrame(() => {
      setTimeout(() => {
        removeToast({ id });
        handleToastResourcesCleanup(id, toastElement);
        handleRemoveToastArea();
      }, CLOSE_ANIMATION_DURATION);
    });
  }, []);

  const handleAllToastElementsClear = () => {
    const currentContainer = toastAreaRef.current;
    if (!currentContainer) return;

    const activeToastIds = Object.keys(timeouts.current);

    activeToastIds.forEach((toastId) => {
      handleToastNodeRemoval(toastId);
    });
  };

  const handleToastTimeoutClear = (toastId: string) => {
    if (timeouts.current[toastId]) {
      clearTimeout(timeouts.current[toastId]);
    }
  };

  const handleToastClose = React.useCallback(
    (toast: ToastItem) => {
      handleToastTimeoutClear(toast.id);
      handleToastNodeRemoval(toast.id);

      if (!useToastStore.getState().toastList.length) {
        toastAreaRef.current?.remove();
        toastAreaRef.current = null;
      }

      toast.closeButton?.();
    },
    [handleToastNodeRemoval],
  );

  const createToastContainer = (toast: ToastItem) => {
    const container = document.createElement('div');
    container.id = toast.id;
    container.className = 'ui-toast-item__container';
    return container;
  };
  const createToastArea = () => {
    if (toastAreaRef.current) return;

    const area = document.createElement('div');
    area.id = 'ui-toastification-area';
    area.className = 'ui-toastification-area__wrapper';
    document.body?.appendChild(area);
    toastAreaRef.current = area;
  };

  const insertToastIntoContainer = (parentContainer: HTMLElement, toastContainer: HTMLElement) => {
    if (parentContainer.firstChild) {
      parentContainer.insertBefore(toastContainer, parentContainer.firstChild);
    } else {
      parentContainer.appendChild(toastContainer);
    }
  };

  const renderToastContent = (container: HTMLElement, toast: ToastItem) => {
    if(!container || !toast) return;

    const root = createRoot(container);
    roots.current[toast.id] = root;

    root.render(
      <Toastification
        key={toast.id}
        variant={toast.variant}
        title={toast.title}
        description={toast.description}
        duration={toast.duration}
        onClose={() => handleToastClose(toast)}
      />,
    );
  };

  const addVisibleAnimationToToast = (container: HTMLElement) => {
    sysFunctions.executeWithAnimationFrame(() => {
      container.classList.add('--visible');
    });
  };

  const handleToastAutoRemovalSchedule = (toast: ToastItem) => {
    timeouts.current[toast.id] = setTimeout(() => {
      handleToastNodeRemoval(toast.id);
    }, toast.duration ?? CLOSE_TIMEOUT_DEFAULT);
  };

  const handleNewToastCreationAndRender = React.useCallback(async (toast: ToastItem) => {
    sysFunctions.executeWithAnimationFrame(() => {
      createToastArea();

      if (!toastAreaRef.current) {
        sysFunctions.devLogWarn('Toast area not found. Cannot render toast.');
        return;
      }

      const toastContainer = createToastContainer(toast);
      insertToastIntoContainer(toastAreaRef.current!, toastContainer);
      renderToastContent(toastContainer, toast);

      addVisibleAnimationToToast(toastContainer);

      handleToastAutoRemovalSchedule(toast);
    });
  }, []);

  const getNewToastsToRender = (toastList: ToastItem[]) => {
    return toastList.filter((item: ToastItem) => !document.getElementById(item.id));
  };

  const handleOrphanedTimeoutsCleanup = (currentToastIds: Set<string>) => {
    Object.keys(timeouts.current).forEach((id) => {
      if (!currentToastIds.has(id)) {
        clearTimeout(timeouts.current[id]);
        delete timeouts.current[id];
      }
    });
  };

  const handleAllResourcesCleanupOnUnmount = () => {
    Object.values(timeouts.current).forEach(clearTimeout);

    const cleanupAllRoots = () => {
      Object.values(roots.current).forEach((root) => {
        try {
          root.unmount();
        } catch (error) {
          sysFunctions.devLogWarn(`Error unmounting toast root on cleanup: ${error}`);
        }
      });
    };

    sysFunctions.executeWithIdleCallback(cleanupAllRoots);
  };

  const shouldClearAllToasts = (currentLength: number, newLength: number) => {
    return currentLength > 0 && newLength === 0;
  };

  const updatePreviousToastLength = () => {
    previousToastListLength.current = toastList.length;
  };

  const handleToastListEmptyState = () => {
    handleAllToastElementsClear();
    previousToastListLength.current = 0;
  };

  const processNewToasts = () => {
    const newToasts = getNewToastsToRender(toastList);
    newToasts.forEach((toast) => {
      handleNewToastCreationAndRender(toast);
    });
  };

  const createOrphanedTimeoutsCleanup = () => {
    const currentToastIds = new Set(toastList.map((t: ToastItem) => t.id));
    return () => handleOrphanedTimeoutsCleanup(currentToastIds);
  };

  React.useEffect(() => {
    if (!document?.body) return;

    if (shouldClearAllToasts(previousToastListLength.current, toastList.length)) {
      handleToastListEmptyState();
      return;
    }

    updatePreviousToastLength();
    processNewToasts();

    return createOrphanedTimeoutsCleanup();
  }, [toastList, toastAreaRef]);

  React.useEffect(() => {
    return handleAllResourcesCleanupOnUnmount;
  }, []);

  return null;
};
