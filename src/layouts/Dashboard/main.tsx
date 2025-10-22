import React, { useState } from 'react';

import { Navbar } from '@/components/Navbar';
import { Sidebar } from '@/components/Sidebar';
import { Outlet, useLocation } from 'react-router-dom';

import './styles.scss';
import type { DashboardLayoutProps } from './types';

const DashboardLayout: React.FC<DashboardLayoutProps> = () => {
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);
  const location = useLocation();

  const handleToggleSidebar = () => {
    setIsSidebarOpen(!isSidebarOpen);
  };

  return (
    <div className="dashboard-layout">
      <Navbar 
        onToggleSidebar={handleToggleSidebar}
        isSidebarOpen={isSidebarOpen}
      />
      <Sidebar 
        isOpen={isSidebarOpen}
        onToggle={handleToggleSidebar}
      />
      <div className={`dashboard-layout__content ${
        isSidebarOpen ? 'dashboard-layout__content--sidebar-open' : 'dashboard-layout__content--sidebar-closed'
      }`}>
        <Outlet key={location.pathname} />
      </div>
    </div>
  );
};

DashboardLayout.displayName = 'DashboardLayout';
export default DashboardLayout;
