import React from 'react';

import classNames from 'classnames';

import Spinner from '../Icons/LoadingIcon';

import { useLoadingComponent } from './hooks';
import './styles.scss';
import type { LoadingProps } from './types';

const Loading = React.forwardRef<HTMLDivElement, LoadingProps>((_props, _ref) => {
  const { props, ref } = useLoadingComponent(_props, _ref);

  return (
    <div
      {...props.nativeDivProps}
      ref={ref}
      className={classNames('ui-loading-component__container', props.nativeDivProps?.className)}
    >
      <Spinner />
    </div>
  );
});

Loading.displayName = 'Loading';
export default Loading;
