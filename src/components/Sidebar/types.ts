import type { IconName } from '@/components/IconView/constants';
import type { LucideIcon } from 'lucide-react';

export interface SidebarProps {
  isOpen: boolean;
  onToggle: () => void;
}

export interface SidebarItem {
  id: string;
  icon?: IconName;
  iconLibrary?: string;
  // Optional lucide icon component to render instead of local SVGs
  lucideIcon?: LucideIcon;
  label: string;
  path: string;
  aliases?: string[];
  end?: boolean;
  hasDropdown?: boolean;
  dropdownItems?: SidebarDropdownItem[];
}

export interface SidebarDropdownItem {
  id: string;
  label: string;
  isActive?: boolean;
  onClick?: () => void;
}
