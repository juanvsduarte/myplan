import type React from 'react';

import './styles.scss';

const Footer: React.FC = () => {
  return (
    <footer className="ui-footer-component__wrapper">
      COPYRIGHT © 2025 <span>Indsiders Tecnologia.</span> Todos os direitos reservados
    </footer>
  );
};

Footer.displayName = 'Footer';

export default Footer;
