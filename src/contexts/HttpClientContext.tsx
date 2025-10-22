import React, { createContext } from 'react';
import type { ReactNode } from 'react';

import { useHttp } from '../hooks/Http/useHttp';
import { requestInterceptor, responseInterceptor } from '../hooks/HttpClient/interceptors/main';

type HttpClientContextType = ReturnType<typeof useHttp>;

// eslint-disable-next-line react-refresh/only-export-components
export const HttpClientContext = createContext<HttpClientContextType | undefined>(undefined);

interface HttpClientProviderProps {
  children: ReactNode;
}

export const HttpClientProvider: React.FC<HttpClientProviderProps> = ({ children }) => {
  const httpClient = useHttp({
    requestInterceptor,
    responseInterceptor,
  });

  return <HttpClientContext.Provider value={httpClient}>{children}</HttpClientContext.Provider>;
};
