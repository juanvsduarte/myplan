import type { IconView, IconViewProps } from '../IconView';

export interface InputProps {
  name?: string;
  label?: string;
  append?: React.ReactElement<IconViewProps, typeof IconView>;
  prepend?: React.ReactElement<IconViewProps, typeof IconView>;
  disabled?: boolean;
  type?: React.InputHTMLAttributes<HTMLInputElement>['type'];
  value?: React.InputHTMLAttributes<HTMLInputElement>['value'];
  placeholder?: string;
  state: {
    error: boolean;
    feedback: string;
  };
  onChange?: React.ChangeEventHandler<HTMLInputElement>;
  nativeInputProps?: Omit<
    React.InputHTMLAttributes<HTMLInputElement>,
    'type' | 'value' | 'placeholder' | 'onChange' | 'name'
  >;
}
