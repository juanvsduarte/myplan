import React from 'react';

import classNames from 'classnames';

import { IconView } from '../IconView/';

import { useModalComponent } from './hooks';
import './styles.scss';
import type { BackdropProps, ModalProps } from './types';
import { validateModalProps } from './validations';

const Modal = React.forwardRef<HTMLDivElement, ModalProps>((_props, _ref) => {
  if (!validateModalProps(_props)) return null;

  const { props, ref } = useModalComponent(_props, _ref);

  return (
    <div
      {...props.root?.nativeDivProps}
      className={classNames('ui-modal-component__wrapper', props.root?.nativeDivProps?.className)}
      ref={ref}
    >
      <div className="ui-modal-component__container">
        <div
          {...(props.backdrop as BackdropProps)?.nativeDivProps}
          onClick={props.onPointerDownOutside}
          onPointerDown={props.onPointerDownOutside}
          className={classNames(
            'ui-modal-component__backdrop',
            !!props.onPointerDownOutside && '--pointer',
            (props.backdrop as BackdropProps)?.nativeDivProps?.className,
          )}
        />

        <div
          {...props.modalContainer?.nativeDivProps}
          className={classNames(
            'ui-modal-component__modal',
            props.variant && `--variant-${props.variant}`,
          )}
        >
          {props.onClose && (
            <button
              className="ui-modal-component__close-button"
              aria-label="Close modal"
              onClick={props.onClose}
            >
              <div className="ui-modal-component__close-icon-wrapper">
                <IconView
                  nativeSvgProps={{
                    className: 'ui-modal-component__close-icon',
                  }}
                  library="outline"
                  name="close"
                />
              </div>
            </button>
          )}

          <div className="ui-modal-component__header">
            {!!props.title && <h2 className="ui-modal-component__title">{props.title}</h2>}
          </div>

          {!!props.children && <div className="ui-modal-component__body">{props.children}</div>}

          {!!props.footerContent && (
            <div className="ui-modal-component__footer">{props.footerContent}</div>
          )}
        </div>
      </div>
    </div>
  );
});

Modal.displayName = 'Modal';
export default Modal;
