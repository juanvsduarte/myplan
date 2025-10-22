import type { IconView, IconViewProps } from '../IconView';

export type ButtonProps = {
  nativeButtonProps?: Omit<React.ButtonHTMLAttributes<HTMLButtonElement>, 'disabled' | 'onClick'>;
  disabled?: boolean;
  onClick?: React.MouseEventHandler<HTMLButtonElement>;
  variant: 'outline' | 'contained' | 'text';
  scheme: 'square' | 'float';
  size: 'xs' | 'md' | 'lg' | 'xl';
  color: 'default' | 'danger';
  label?: string;
  icon?: React.ReactElement<IconViewProps, typeof IconView>;
  append?: React.ReactElement<IconViewProps, typeof IconView>;
  prepend?: React.ReactElement<IconViewProps, typeof IconView>;
  full?: boolean;
};
