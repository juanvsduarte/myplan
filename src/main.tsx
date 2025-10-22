// import { StrictMode } from 'react';

import { CookiesProvider } from 'react-cookie';
import { createRoot } from 'react-dom/client';
import { RouterProvider } from 'react-router-dom';

import './assets/styles/main.scss';
import router from './router';
import { HttpClientProvider } from './contexts/HttpClientContext';

createRoot(document.getElementById('root')!).render(
  // <StrictMode>
  <CookiesProvider>
    <HttpClientProvider>
      <RouterProvider router={router} />
    </HttpClientProvider>
  </CookiesProvider>,
  // </StrictMode>,
);
