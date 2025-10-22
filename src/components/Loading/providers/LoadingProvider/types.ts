import type React from 'react';

export type LoadingProviderProps = {
  children: React.ReactNode | React.ReactNode[];
};

export type LoadingHook = () => {
  startLoading: () => void;
  stopLoading: () => void;
  isLoading: boolean;
};