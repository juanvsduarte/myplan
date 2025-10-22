import React from 'react';

import sysFunctions from '@/utils/functions';
import { createRoot } from 'react-dom/client';

import Loading from '../../main';
import { useLoadingStore } from '../../store';

import type { LoadingAreaComponentHook } from './types';

const CLOSE_ANIMATION_DURATION = 500;

export const useLoadingAreaComponent: LoadingAreaComponentHook = () => {
  const { isGlobalLoading } = useLoadingStore();

  const loadingAreaRef = React.useRef<HTMLDivElement | null>(null);
  const rootRef = React.useRef<ReturnType<typeof createRoot> | null>(null);

  const createLoadingArea = () => {
    if (loadingAreaRef.current) return;

    const area = document.createElement('div');
    area.id = 'ui-loading-area';
    area.className = 'ui-loading-area__wrapper';
    document.body?.appendChild(area);
    loadingAreaRef.current = area;
  };

  const removeLoadingArea = () => {
    const performRemove = () => {
      if (!loadingAreaRef.current) return;

      if (rootRef.current) {
        try {
          rootRef.current.unmount();
        } catch (error) {
          sysFunctions.devLogWarn(`Error unmounting loading root: ${error}`);
        }
        rootRef.current = null;
      }

      loadingAreaRef.current.remove();
      loadingAreaRef.current = null;
    };

    sysFunctions.executeWithIdleCallback(performRemove);
  };

  const renderLoading = (container: HTMLElement) => {
    if (!container) return;

    const root = createRoot(container);
    rootRef.current = root;

    root.render(<Loading />);
  };

  const addExitAnimationToLoading = (loadingElement: HTMLElement) => {
    requestAnimationFrame(() => {
      loadingElement.classList.add('--exiting');
    });
  };

  const addVisibleAnimationToLoading = (loadingElement: HTMLElement) => {
    requestAnimationFrame(() => {
      loadingElement.classList.add('--visible');
    });
  };

  const handleCreationAndRendering = () => {
    sysFunctions.executeWithAnimationFrame(() => {
      createLoadingArea();

      if (!loadingAreaRef.current) {
        sysFunctions.devLogWarn('Loading area could not be created');
        return;
      }

      renderLoading(loadingAreaRef.current);
      addVisibleAnimationToLoading(loadingAreaRef.current);
    });
  };

  const handleRemoveLoadingArea = () => {
    if (!loadingAreaRef.current) return;

    addExitAnimationToLoading(loadingAreaRef.current);

    setTimeout(() => {
      sysFunctions.executeWithAnimationFrame(() => {
        removeLoadingArea();
      });
    }, CLOSE_ANIMATION_DURATION);
  };

  React.useEffect(() => {
    if (!document?.body) return;

    if (!isGlobalLoading) {
      handleRemoveLoadingArea();
      return;
    }

    handleCreationAndRendering();
  }, [isGlobalLoading]);

  React.useEffect(() => {
    return removeLoadingArea;
  }, []);

  return null;
};
