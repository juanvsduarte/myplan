import { useLoadingStore } from '../../store';

import type { LoadingHook } from './types';


export const useLoading: LoadingHook = () => {
  const { setLoading, isGlobalLoading } = useLoadingStore();

  const startLoading = (): void => {
    setLoading(true);
  };

  const stopLoading = (): void => {
    setLoading(false);
  };

  return {
    startLoading,
    stopLoading,
    isLoading: isGlobalLoading,
  };
};
