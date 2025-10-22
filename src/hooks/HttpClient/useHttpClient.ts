import { useContext } from 'react';

import { HttpClientContext } from '../../contexts/HttpClientContext';

export const useHttpClient = () => {
  const context = useContext(HttpClientContext);

  if (context === undefined) {
    throw new Error('useHttpClient deve ser usado dentro de um HttpClientProvider');
  }

  return context;
};
