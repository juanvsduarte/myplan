import type { TooltipProps } from './types';

export function validateTooltipProps(props: TooltipProps) {
  return Boolean(props.children && props.content);
}
