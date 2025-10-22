import React, { forwardRef, useRef } from 'react';
import classNames from 'classnames';

import { DEFAULT_ICON_LIBRARY } from './constants';

export type IconViewProps = {
  nativeSvgProps?: React.SVGProps<SVGSVGElement>;
  name: string;
  library?: string;
};

type ResolvedIconViewProps = IconViewProps & { library: string };

const validateIconViewProps = (props: ResolvedIconViewProps): boolean => {
  if (!props.name || !props.library) {
    if (process.env.NODE_ENV === 'development') {
      // eslint-disable-next-line no-console
      console.error('Missing required props (name, library)');
    }
    return false;
  }
  return true;
};

type IconModule = {
  default: React.ComponentType<React.SVGProps<SVGSVGElement>>;
};

// Map all SVG assets from the icon folders to eager React components
const svgModules = import.meta.glob<IconModule>('@/assets/svgs/**/*.svg', {
  query: { react: '' },
  eager: true,
});

const iconComponents = Object.entries(svgModules).reduce<
  Record<string, React.ComponentType<React.SVGProps<SVGSVGElement>>>
>((accumulator, [key, module]) => {
  const match = key.match(/\/svgs\/(.+)\.svg(?:\?react)?$/);
  if (match) {
    const [, relativePath] = match;
    const segments = relativePath.split('/').filter(Boolean);
    const iconName = segments.pop();
    const libraryName = segments.pop();

    if (libraryName && iconName && module?.default) {
      accumulator[`${libraryName}/${iconName}`] = module.default;
    }
  }
  return accumulator;
}, {});

const getIconComponent = (library: string, name: string) => {
  const key = `${library}/${name}`;
  const component = iconComponents[key];

  if (!component && process.env.NODE_ENV === 'development') {
    // eslint-disable-next-line no-console
    console.error(`SVG not found: ${library}/${name}`);
  }

  return component ?? null;
};

export const IconView = forwardRef<SVGSVGElement, IconViewProps>((props, ref) => {
  const resolvedProps: ResolvedIconViewProps = {
    ...props,
    library: props.library ?? DEFAULT_ICON_LIBRARY,
  };

  if (!validateIconViewProps(resolvedProps)) {
    return null;
  }

  const { library, name, nativeSvgProps } = resolvedProps;
  const iconRef = useRef<SVGSVGElement>(null);
  const resolvedRef = (ref ?? iconRef) as React.RefObject<SVGSVGElement>;
  const IconComponent = library ? getIconComponent(library, name) : null;

  if (!IconComponent) {
    return null;
  }

  return (
    <IconComponent
      ref={resolvedRef}
      {...nativeSvgProps}
      className={classNames('ui-icon-component__container', nativeSvgProps?.className)}
    />
  );
});

IconView.displayName = 'IconView';
