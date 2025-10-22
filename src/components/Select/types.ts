import type { IconView, IconViewProps } from '../IconView';

export type DropdownOption = {
  id: string | number;
  text: string;
  append?: React.ReactElement<IconViewProps, typeof IconView>;
  prepend?: React.ReactElement<IconViewProps, typeof IconView>;
};

export type DropdownSelectProps = {
  label?: string;
  name?: string;
  placeholder?: string;
  disabled?: boolean;
  append?: React.ReactElement<IconViewProps, typeof IconView>;
  prepend?: React.ReactElement<IconViewProps, typeof IconView>;
  value?: string | number;
  selectedOption?: DropdownOption | null;
  options?: DropdownOption[];
  onSelect?: (option: DropdownOption | null) => void;
  state: {
    error: boolean;
    feedback: string;
  };
  side?: 'top' | 'right' | 'bottom' | 'left';
  sideOffset?: number;
  align?: 'start' | 'center' | 'end';
  alignOffset?: number;
  open?: boolean;
  onOpenChange?: (open: boolean) => void;
  nativeInputProps?: React.InputHTMLAttributes<HTMLInputElement>;
};
