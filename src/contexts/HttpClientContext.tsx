import React, { createContext } from 'react';
import type { ReactNode } from 'react';

import { useHttpMock } from '../hooks/Http/useHttpMock';

type HttpClientContextType = ReturnType<typeof useHttpMock>;

// eslint-disable-next-line react-refresh/only-export-components
export const HttpClientContext = createContext<HttpClientContextType | undefined>(undefined);

interface HttpClientProviderProps {
  children: ReactNode;
}

export const HttpClientProvider: React.FC<HttpClientProviderProps> = ({ children }) => {
  const httpClient = useHttpMock();

  return <HttpClientContext.Provider value={httpClient}>{children}</HttpClientContext.Provider>;
};
