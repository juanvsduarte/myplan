export type ToastificationProps = {
  variant: 'success' | 'error' | 'info' | 'warning';
  title?: string;
  description?: string;
  duration?: number;
  onClose?: () => void;
  nativeDivProps?: React.HTMLAttributes<HTMLDivElement>;
};

export type ToastificationComponentHook = (
  props: ToastificationProps,
  ref: React.ForwardedRef<HTMLDivElement>,
) => {
  props: ToastificationProps;
  ref: React.RefObject<HTMLDivElement | null>;
  handleIcon: () => React.ReactElement | null;
};
