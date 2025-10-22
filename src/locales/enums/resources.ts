import translationsEN from '../translations/en';
import translationsPT from '../translations/pt';

const resources = {
  pt: {
    translation: translationsPT,
  },
  en: {
    translation: translationsEN,
  },
} as const;

export default resources;
