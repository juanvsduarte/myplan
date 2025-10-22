import { LoadingProvider } from '@/components/Loading';
import { Outlet } from 'react-router-dom';

import { ModalProvider } from './components/Modal';
import { ToastificationProvider } from './components/Toastification';

function App() {
  return (
    <ToastificationProvider>
      <LoadingProvider>
        <ModalProvider>
          <Outlet />
        </ModalProvider>
      </LoadingProvider>
    </ToastificationProvider>
  );
}

export default App;
