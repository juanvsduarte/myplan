export type LoadingState = {
  isGlobalLoading: boolean;
};

export type LoadingActions = {
  setLoading: (isLoading: boolean) => void;
};

export type LoadingStore = LoadingState & LoadingActions;
