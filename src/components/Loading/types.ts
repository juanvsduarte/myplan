export type LoadingProps = {
  nativeDivProps?: React.HTMLAttributes<HTMLDivElement>;
};

export type LoadingComponentHook = (
  props: LoadingProps,
  ref: React.ForwardedRef<HTMLDivElement>,
) => {
  props: LoadingProps;
  ref: React.RefObject<HTMLDivElement | null>;
};
