import i18n from 'i18next';
import { initReactI18next } from 'react-i18next';

import resources from './enums/resources';

i18n.use(initReactI18next).init({
  resources: resources,
  fallbackLng: 'pt-BR',
  defaultNS: 'translation',
  ns: ['translation'],
  interpolation: {
    escapeValue: false,
  },
  load: 'languageOnly',
  react: {
    useSuspense: true,
  },
});

export default i18n;
