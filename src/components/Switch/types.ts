import type React from 'react';

export type SwitchSize = 'sm' | 'md' | 'lg' | 'xl';

export type SwitchProps = {
  label?: string;
  name?: string;
  size: SwitchSize;
  checked?: boolean;
  disabled?: boolean;
  nativeInputProps?: Omit<
    React.InputHTMLAttributes<HTMLInputElement>,
    'checked' | 'disabled' | 'onChange' | 'type' | 'name'
  >;
  reverse?: boolean;
  onChange?: React.ChangeEventHandler<HTMLInputElement>;
};

export type SwitchComponentHook = (
  props: SwitchProps,
  ref?: React.Ref<HTMLDivElement>,
) => {
  props: SwitchProps;
  ref: React.RefObject<HTMLDivElement>;
};
