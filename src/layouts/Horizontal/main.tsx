import type React from 'react';

import { Footer } from '@/components/Footer';

import './styles.scss';
import type { HorizontalLayoutProps } from './types';

const HorizontalLayout: React.FC<HorizontalLayoutProps> = (props) => {
  return (
    <div className="horizontal-layout__wrapper">
      <div className="horizontal-layout__container">{props.children}</div>
      <Footer />
    </div>
  );
};

HorizontalLayout.displayName = 'HorizontalLayout';
export default HorizontalLayout;
