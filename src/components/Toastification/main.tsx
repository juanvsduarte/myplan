import React from 'react';

import { IconView } from '../IconView';

import { useToastificationComponent } from './hooks';
import './styles.scss';
import type { ToastificationProps } from './types';

const Toastification = React.forwardRef<HTMLDivElement, ToastificationProps>((_props, _ref) => {
  const { props, ref, handleIcon } = useToastificationComponent(_props, _ref);

  return (
    <div
      ref={ref}
      className="ui-toastication-component__wrapper"
      data-alert={props.variant}
    >
      <div className="ui-toastication-component__left-content">
        <div className="ui-toastication-component__title-content">
          {handleIcon()}
          {!!props.title && <span className="ui-toastication-component__title">{props.title}</span>}
        </div>
        {!!props.description && (
          <div className="ui-toastication-component__description">{props.description}</div>
        )}
      </div>

      {!!props.onClose && (
        <div className="ui-toastication-component__right-content">
          <IconView
            nativeSvgProps={{
              className: 'ui-toastication-component__close-icon',
              onClick: props.onClose,
            }}
            library="outline"
            name="close"
          />
        </div>
      )}
    </div>
  );
});

Toastification.displayName = 'Toastification';
export default Toastification;