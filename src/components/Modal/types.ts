export type BackdropProps = {
  zIndex?: number;
  nativeDivProps?: React.HTMLAttributes<HTMLDivElement>;
};

export type ModalProps = {
  root?: {
    zIndex?: number;
    nativeDivProps?: React.HTMLAttributes<HTMLDivElement>;
  };
  backdrop?: BackdropProps | boolean;
  modalContainer?: {
    zIndex?: number;
    nativeDivProps?: React.HTMLAttributes<HTMLDivElement>;
  };
  variant: 'default' | 'error';
  zIndex?: number;
  nativeDivProps?: React.HTMLAttributes<HTMLDivElement>;
  footerContent?: React.ReactNode | React.ReactNode[];
  title?: string;
  children?: React.ReactNode | React.ReactNode[];
  onClose?: () => void;
  onPointerDownOutside?: (event: React.PointerEvent<HTMLDivElement>) => void;
};

export type ModalComponentHook = (
  props: ModalProps,
  ref: React.ForwardedRef<HTMLDivElement>,
) => {
  props: ModalProps;
  ref: React.RefObject<HTMLDivElement>;
};
