import React from 'react';

import type { Site } from '@/router/ProtectRoutes/types';

const SITES_STORAGE_KEY = 'sites';
const CURRENT_SITE_STORAGE_KEY = 'currentSite';
const CURRENT_SITE_ID_STORAGE_KEY = 'currentSiteId';
const SITE_ID_STORAGE_KEY = 'siteId';
const SITE_CHANGED_EVENT = 'myind:site-changed';

const safeParseJSON = <T,>(payload: string | null): T | null => {
  if (!payload) {
    return null;
  }

  try {
    return JSON.parse(payload) as T;
  } catch {
    return null;
  }
};

export const getSiteIdentifier = (site: Site): string => {
  // Preferir SEMPRE o ID numérico do site para integrações
  if (site.id !== undefined && site.id !== null) {
    return String(site.id);
  }

  // Fallbacks: guid, name, displayName
  if (site.guid) {
    return site.guid;
  }

  if (site.name) {
    return String(site.name);
  }

  if (site.displayName) {
    return String(site.displayName);
  }

  return '';
};

export const useSitesSelector = () => {
  const [sites, setSites] = React.useState<Site[]>([]);
  const [selectedSiteId, setSelectedSiteId] = React.useState('');

  const hydrateFromStorage = React.useCallback(() => {
    const storedSites = safeParseJSON<Site[]>(localStorage.getItem(SITES_STORAGE_KEY)) ?? [];
    setSites(storedSites);

    const storedCurrentSite = safeParseJSON<Site>(localStorage.getItem(CURRENT_SITE_STORAGE_KEY));
    const storedCurrentId = localStorage.getItem(CURRENT_SITE_ID_STORAGE_KEY) ?? '';

    const derivedId = storedCurrentSite ? getSiteIdentifier(storedCurrentSite) : '';
    if (derivedId) {
      setSelectedSiteId(derivedId);
      localStorage.setItem(CURRENT_SITE_ID_STORAGE_KEY, derivedId);
      localStorage.setItem(SITE_ID_STORAGE_KEY, derivedId);
      return;
    }

    if (storedCurrentId) {
      setSelectedSiteId(storedCurrentId);
      localStorage.setItem(SITE_ID_STORAGE_KEY, storedCurrentId);
      return;
    }

    if (storedSites.length > 0) {
      const fallbackId = getSiteIdentifier(storedSites[0]);
      if (fallbackId) {
        setSelectedSiteId(fallbackId);
        localStorage.setItem(CURRENT_SITE_ID_STORAGE_KEY, fallbackId);
        localStorage.setItem(SITE_ID_STORAGE_KEY, fallbackId);
        localStorage.setItem(CURRENT_SITE_STORAGE_KEY, JSON.stringify(storedSites[0]));
      }
    }
  }, []);

  React.useEffect(() => {
    hydrateFromStorage();
  }, [hydrateFromStorage]);

  React.useEffect(() => {
    const handleStorage = (event: StorageEvent) => {
      if (
        event.key === null ||
        event.key === SITES_STORAGE_KEY ||
        event.key === CURRENT_SITE_STORAGE_KEY ||
        event.key === CURRENT_SITE_ID_STORAGE_KEY ||
        event.key === SITE_ID_STORAGE_KEY
      ) {
        hydrateFromStorage();
      }
    };

    window.addEventListener('storage', handleStorage);
    // Ouvir alterações do site via evento customizado (mesma aba)
    const handleSiteChanged = (ev: Event) => {
      const e = ev as CustomEvent<{ siteId: string }>;
      const newId = e.detail?.siteId ?? '';
      if (newId !== selectedSiteId) {
        setSelectedSiteId(newId);
      }
    };
    window.addEventListener(SITE_CHANGED_EVENT, handleSiteChanged as EventListener);

    return () => {
      window.removeEventListener('storage', handleStorage);
      window.removeEventListener(SITE_CHANGED_EVENT, handleSiteChanged as EventListener);
    };
  }, [hydrateFromStorage, selectedSiteId]);

  const handleSelectSite = React.useCallback(
    (siteIdentifier: string) => {
      setSelectedSiteId(siteIdentifier);

      if (siteIdentifier) {
        localStorage.setItem(CURRENT_SITE_ID_STORAGE_KEY, siteIdentifier);
        localStorage.setItem(SITE_ID_STORAGE_KEY, siteIdentifier);
      } else {
        localStorage.removeItem(CURRENT_SITE_ID_STORAGE_KEY);
        localStorage.removeItem(SITE_ID_STORAGE_KEY);
      }

      const selectedSite =
        sites.find((site) => getSiteIdentifier(site) === siteIdentifier) ?? null;

      if (selectedSite) {
        localStorage.setItem(CURRENT_SITE_STORAGE_KEY, JSON.stringify(selectedSite));
      } else {
        localStorage.removeItem(CURRENT_SITE_STORAGE_KEY);
      }

      // Notificar outras instâncias do hook na mesma aba
      try {
        window.dispatchEvent(
          new CustomEvent<{ siteId: string }>(SITE_CHANGED_EVENT, {
            detail: { siteId: siteIdentifier },
          }),
        );
      } catch {}
    },
    [sites],
  );

  return {
    sites,
    selectedSiteId,
    handleSelectSite,
  };
};

