import React from 'react';
import { LayoutDashboard, LineChart, PlaneLanding, TrendingUpDownIcon } from 'lucide-react';

import { IconView } from '@/components/IconView';
import { NavLink, useLocation, useNavigate } from 'react-router-dom';

import './styles.scss';
import type { SidebarProps, SidebarItem } from './types';

const normalizePath = (path: string) => {
  if (!path) {
    return '/';
  }

  if (path === '/') {
    return '/';
  }

  return path.replace(/\/+$/, '');
};

const SIDEBAR_ITEMS: SidebarItem[] = [
  {
    id: 'dashboard',
    lucideIcon: LayoutDashboard,
    label: 'Analises',
    path: '/dashboard',
    aliases: ['/'],
    end: true,
  },
  {
    id: 'mps',
    lucideIcon: TrendingUpDownIcon,
    label: 'Plano Mestre (MPS)',
    path: '/mps',
  },
];

const matchPathname = (item: SidebarItem, currentPath: string) => {
  const normalizedTarget = normalizePath(item.path);
  const normalizedAliases = (item.aliases ?? []).map(normalizePath);

  if (item.end) {
    return (
      currentPath === normalizedTarget || normalizedAliases.some((alias) => alias === currentPath)
    );
  }

  const isExactMatch = currentPath === normalizedTarget;
  const isNestedMatch =
    normalizedTarget !== '/' && currentPath.startsWith(`${normalizedTarget}/`);

  if (isExactMatch || isNestedMatch) {
    return true;
  }

  return normalizedAliases.some((alias) => {
    if (alias === '/') {
      return currentPath === '/';
    }

    return currentPath === alias || currentPath.startsWith(`${alias}/`);
  });
};

const Sidebar: React.FC<SidebarProps> = ({ isOpen, onToggle }) => {
  const location = useLocation();
  const navigate = useNavigate();
  const currentPath = React.useMemo(
    () => normalizePath(location.pathname || '/'),
    [location.pathname],
  );

  const handleLinkClick = React.useCallback(
    (path: string) => {
      navigate(path);
      if (isOpen) {
        onToggle();
      }
    },
    [isOpen, navigate, onToggle],
  );


  return (
    <aside className={`sidebar ${isOpen ? 'sidebar--open' : 'sidebar--closed'}`}>
      <div className="sidebar__content">
        {SIDEBAR_ITEMS.map((item) => (
          <NavLink
            key={item.id}
            to={item.path}
            end={item.end}
            className={({ isActive }) => {
              const active = isActive || matchPathname(item, currentPath);
              return `sidebar__item${active ? ' sidebar__item--active' : ''}`;
            }}
            onClick={(e) => {
              e.preventDefault();
              handleLinkClick(item.path);
            }}
            aria-current={matchPathname(item, currentPath) ? 'page' : undefined}
          >
            <div className="sidebar__item-icon">
              {item.lucideIcon ? (
                <item.lucideIcon size={18} />
              ) : (
                <IconView library={item.iconLibrary ?? 'icons'} name={item.icon ?? ''} />
              )}
            </div>
            <span className="sidebar__item-label">{item.label}</span>
          </NavLink>
        ))}
      </div>

      
    </aside>
  );
};

Sidebar.displayName = 'Sidebar';
export default Sidebar;
