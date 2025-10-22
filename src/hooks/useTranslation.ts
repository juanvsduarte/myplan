import i18n from '@/locales';
import type { TranslationKeys } from '@/locales/enums/keys';
import type { SupportedLanguages } from '@/locales/types';
import { useTranslation as useI18nTranslation } from 'react-i18next';

export const useTranslation = () => {
  const { t: originalT } = useI18nTranslation();

  // Função de tradução que usa o namespace 'translation' por padrão
  const t = (key: TranslationKeys, options?: Record<string, unknown>) => {
    // Como as suas traduções estão no namespace 'translation',
    // usamos esse namespace por padrão
    return originalT(key, { ...options, ns: 'translation' });
  };

  // Função para trocar idioma com tipagem
  const changeLanguage = (language: SupportedLanguages) => {
    i18n.changeLanguage(language);
  };

  // Função para obter idioma atual
  const getCurrentLanguage = (): SupportedLanguages => {
    return i18n.language as SupportedLanguages;
  };

  // Função para obter idiomas disponíveis
  const getAvailableLanguages = (): SupportedLanguages[] => {
    return Object.keys(i18n.options.resources || {}) as SupportedLanguages[];
  };

  const reloadResources = async () => {
    await i18n.reloadResources();
  };

  return {
    t,
    changeLanguage,
    getCurrentLanguage,
    getAvailableLanguages,
    reloadResources,
    i18n,
  };
};
