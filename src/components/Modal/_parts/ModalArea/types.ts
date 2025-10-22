import type React from 'react';

export type ModalAreaProps = {
  nativeDivProps?: Omit<React.HTMLAttributes<HTMLDivElement>, 'ref'>;
};

export type ModalAreaComponentHook = () => null;
