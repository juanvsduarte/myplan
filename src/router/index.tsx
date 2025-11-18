import App from '@/App';
import { DashboardLayout } from '@/layouts/Dashboard';
import { Dashboard } from '@/screens/Dashboard';
import { Mps } from '@/screens/Mps';
import NotFoundPage from '@/screens/NotFound/main';
import { createBrowserRouter } from 'react-router-dom';

//import ProtecteRoutes from './ProtectRoutes';

const router = createBrowserRouter([
  {
    path: '/',
    element: <App />,
    errorElement: <NotFoundPage />,
    children: [
      {
        path: '*',
        element: <DashboardLayout />,
            children: [
              {
                index: true,
                element: <Dashboard />,
              },
              {
                path: 'dashboard',
                element: <Dashboard />,
              },
              {
                path: 'mps',
                element: <Mps />,
              },
            
        ],
      },
    ],
  },
], {
  basename: import.meta.env.BASE_URL,
});

export default router;
