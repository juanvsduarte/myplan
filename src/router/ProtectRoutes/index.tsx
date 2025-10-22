import React from 'react';

import { useLoadingStore } from '@/components/Loading/store';
import { useTranslation } from '@/hooks';
import { useHttpClient } from '@/hooks/HttpClient/useHttpClient';
import HorizontalLayout from '@/layouts/Horizontal/main';
import sysFunctions from '@/utils/functions';
import { useCookies } from 'react-cookie';
import { Outlet, useNavigate } from 'react-router-dom';

import ability from '@/libs/acl/ability';
import type {
  EnvironmentLinks,
  LoggedAccountInfo,
  PermissionNode,
  PermissionsCookie,
  PermissionsResponse,
  Site,
  UserInfoCookie,
} from './types';
import type { SupportedLanguages } from '@/locales/types';

const TARGET_PERMISSION = 'myforecast';

type EnsureSitesOptions = {
  persistCookie?: boolean;
};

const safeJSONParse = <T,>(payload: string | null | undefined): T | null => {
  if (!payload) {
    return null;
  }

  try {
    return JSON.parse(payload) as T;
  } catch (error) {
    sysFunctions.devLogWarn('Failed to parse JSON payload', error);
    return null;
  }
};

const getEnvironmentLinks = (): EnvironmentLinks => {
  const origin = window.location.origin;
  const isProd =
    origin.includes('indsiders.com') &&
    !origin.includes('dev') &&
    !origin.includes('homolog');
  const isHomolog = origin.includes('homolog');
  const isLocalhost = origin.includes('localhost');

  if (isProd) {
    return {
      mySfcLink: 'https://mysfc-v2.indsiders.com/',
      myIndLink: 'https://myind-v2.indsiders.com/',
      myIndApiLink: 'https://api-v2.indsiders.com',
    };
  }

  if (isHomolog) {
    return {
      mySfcLink: 'https://mysfc-homolog.indsiders.com/',
      myIndLink: 'https://myind-homolog.indsiders.com/',
      myIndApiLink: 'https://app-indsiders-api-homolog.azurewebsites.net',
    };
  }

  if (isLocalhost) {
    return {
      mySfcLink: 'http://localhost:8081/',
      myIndLink: 'http://localhost:8080/',
      myIndApiLink: 'http://localhost:51686',
    };
  }

  return {
    mySfcLink: 'https://mysfc-dev.indsiders.com/',
    myIndLink: 'https://myind-dev.indsiders.com/',
    myIndApiLink: 'https://app-indsiders-api-dev.azurewebsites.net',
  };
};

const buildMyIndLoginUrl = () => {
  const { myIndLink } = getEnvironmentLinks();

  if (!myIndLink) {
    return '/';
  }

  if (myIndLink.endsWith('/')) {
    return `${myIndLink}login`;
  }

  return `${myIndLink}/login`;
};

const buildMyIndApiUrl = (path: string) => {
  const { myIndApiLink } = getEnvironmentLinks();

  if (!myIndApiLink) {
    return path;
  }

  const base = myIndApiLink.endsWith('/') ? myIndApiLink.slice(0, -1) : myIndApiLink;
  const normalizedPath = path.startsWith('/') ? path : `/${path}`;

  return `${base}${normalizedPath}`;
};

const hasRequiredPermission = (permissionsList?: PermissionNode[] | null) =>
  Array.isArray(permissionsList) && permissionsList.some((item) => item.name === TARGET_PERMISSION);

const resolveSupportedLanguage = (language?: string): SupportedLanguages => {
  const supportedLanguages: SupportedLanguages[] = ['pt-BR', 'en-US'];
  if (language && supportedLanguages.includes(language as SupportedLanguages)) {
    return language as SupportedLanguages;
  }
  return 'pt-BR';
};

export default function ProtecteRoutes() {
  const navigate = useNavigate();
  const httpClient = useHttpClient();
  const { changeLanguage } = useTranslation();
  const setLoading = useLoadingStore((state) => state.setLoading);

  const startLoading = React.useCallback(() => {
    setLoading(true);
  }, [setLoading]);

  const stopLoading = React.useCallback(() => {
    setLoading(false);
  }, [setLoading]);

  const [cookies, setCookie, removeCookie] = useCookies([
    'userInfo',
    'permissions',
    'company',
  ]);

  const cookieOptions = React.useMemo(() => {
    const isIndsidersDomain = window.location.hostname.includes('indsiders.com');

    return isIndsidersDomain
      ? ({ path: '/', domain: 'indsiders.com' } as const)
      : ({ path: '/' } as const);
  }, []);

  const redirectToLogin = React.useCallback(() => {
    const loginUrl = buildMyIndLoginUrl();

    removeCookie('userInfo', cookieOptions);
    removeCookie('permissions', cookieOptions);
    removeCookie('company', cookieOptions);

    localStorage.removeItem('accessToken');
    localStorage.removeItem('temporary_token');
    localStorage.removeItem('userData');
    localStorage.removeItem('prefix');
    localStorage.removeItem('sites');
    localStorage.removeItem('currentSite');
    localStorage.removeItem('loggedAccountsInfo');

    if (loginUrl === '/') {
      navigate('/', { replace: true });
      return;
    }

    window.location.href = loginUrl;
  }, [cookieOptions, navigate, removeCookie]);

  const ensureSitesPersistence = React.useCallback(
    (userInfo: UserInfoCookie | undefined | null, sites: Site[] | undefined, options?: EnsureSitesOptions) => {
      if (!userInfo) {
        return null;
      }

      const normalizedSites = Array.isArray(sites) ? sites : [];
      const storedSite = safeJSONParse<Site>(localStorage.getItem('currentSite'));
      const cookieSite = userInfo.currentSite;

      const resolveComparableValue = (value: unknown) => {
        if (value === undefined || value === null) {
          return null;
        }

        return String(value);
      };

      const isSameSite = (target: Site | null | undefined, source: Site | null | undefined) => {
        if (!target || !source) {
          return false;
        }

        const targetGuid = resolveComparableValue(target.guid);
        const sourceGuid = resolveComparableValue(source.guid);

        if (targetGuid && sourceGuid && targetGuid === sourceGuid) {
          return true;
        }

        const targetId = resolveComparableValue(target.id);
        const sourceId = resolveComparableValue(source.id);

        return Boolean(targetId && sourceId && targetId === sourceId);
      };

      const candidates = [storedSite, cookieSite].filter(Boolean) as Site[];

      let resolvedSite: Site | null = null;

      for (const candidate of candidates) {
        const match = normalizedSites.find((site) => isSameSite(site, candidate));

        if (match) {
          resolvedSite = match;
          break;
        }
      }

      if (!resolvedSite && normalizedSites.length > 0) {
        [resolvedSite] = normalizedSites;
      }

      if (normalizedSites.length > 0) {
        localStorage.setItem('sites', JSON.stringify(normalizedSites));
      } else {
        localStorage.removeItem('sites');
      }

      if (resolvedSite) {
        localStorage.setItem('currentSite', JSON.stringify(resolvedSite));
      } else {
        localStorage.removeItem('currentSite');
      }

      const nextUserInfo: UserInfoCookie = {
        ...userInfo,
        userData: {
          ...userInfo.userData,
          sites: normalizedSites,
        },
        currentSite: resolvedSite ?? null,
      };

      if (options?.persistCookie) {
        const hasSitesChanged =
          JSON.stringify(userInfo.userData?.sites ?? []) !== JSON.stringify(normalizedSites);
        const hasCurrentSiteChanged =
          JSON.stringify(userInfo.currentSite ?? null) !== JSON.stringify(nextUserInfo.currentSite ?? null);

        if (hasSitesChanged || hasCurrentSiteChanged) {
          setCookie('userInfo', nextUserInfo, cookieOptions);
        }
      }

      return nextUserInfo;
    },
    [cookieOptions, setCookie],
  );

  const updateSitesAndPermissions = React.useCallback(
    async (userInfo: UserInfoCookie | undefined | null) => {
      if (!userInfo) {
        redirectToLogin();
        return;
      }

      try {
        const response = await httpClient.get<PermissionsResponse>(
          buildMyIndApiUrl('/api/user/permissions'),
        );

        const permissionsPayload = response.data?.data?.permissions ?? [];
        const sitesPayload = response.data?.data?.sites ?? [];

        const updatedUserInfo =
          ensureSitesPersistence(userInfo, sitesPayload) ??
          ({
            ...userInfo,
            userData: {
              ...userInfo.userData,
              sites: sitesPayload,
            },
            currentSite: sitesPayload.length > 0 ? sitesPayload[0] : null,
          } as UserInfoCookie);

        setCookie('userInfo', updatedUserInfo, cookieOptions);
        setCookie(
          'permissions',
          { permissions: permissionsPayload } satisfies PermissionsCookie,
          cookieOptions,
        );
      } catch (error) {
        sysFunctions.devLogError('Failed to update user permissions or sites', error);
        throw error;
      }
    },
    [cookieOptions, ensureSitesPersistence, httpClient, setCookie],
  );

  const hasFetchedPermissionsRef = React.useRef(false);

  const verifyConnection = React.useCallback(
    (
      rawUserInfo: UserInfoCookie | undefined,
      permissionsCookie: PermissionsCookie | undefined,
      companyCookie: string | undefined,
    ) => {
      if (!rawUserInfo) {
        redirectToLogin();
        return;
      }

      const permissionsList = permissionsCookie?.permissions;
      const hasPermission = hasRequiredPermission(permissionsList);

      const normalizedUserInfo =
        ensureSitesPersistence(rawUserInfo, rawUserInfo.userData?.sites, { persistCookie: true }) ??
        rawUserInfo;

      if (!hasPermission) {
        redirectToLogin();
        return;
      }

      const locale = resolveSupportedLanguage(normalizedUserInfo.language);
      changeLanguage(locale);
      if (normalizedUserInfo.userData?.ability) {
        ability.update(normalizedUserInfo.userData.ability as any);
      }

      if (normalizedUserInfo.accessToken) {
        localStorage.setItem('accessToken', normalizedUserInfo.accessToken);
      } else {
        localStorage.removeItem('accessToken');
      }

      if (normalizedUserInfo.temporaryToken) {
        localStorage.setItem('temporary_token', normalizedUserInfo.temporaryToken);
      } else {
        localStorage.removeItem('temporary_token');
      }

      if (normalizedUserInfo.userData) {
        localStorage.setItem('userData', JSON.stringify(normalizedUserInfo.userData));
      } else {
        localStorage.removeItem('userData');
      }

      if (companyCookie) {
        localStorage.setItem('prefix', companyCookie);
      } else {
        localStorage.removeItem('prefix');
      }

      const infoAccount: LoggedAccountInfo | null = normalizedUserInfo.userData
        ? {
            guid: normalizedUserInfo.userData.guid,
            employee_id: normalizedUserInfo.userData.employee_id,
            first_name: normalizedUserInfo.userData.first_name,
            last_name: normalizedUserInfo.userData.last_name,
            job_role: normalizedUserInfo.userData.job_role,
            photo: normalizedUserInfo.userData.photo,
          }
        : null;

      if (infoAccount?.guid) {
        const loggedAccounts =
          safeJSONParse<LoggedAccountInfo[]>(localStorage.getItem('loggedAccountsInfo')) ?? [];

        const alreadyExists = loggedAccounts.some((account) => account.guid === infoAccount.guid);

        const nextLoggedAccounts = alreadyExists
          ? loggedAccounts
          : [infoAccount, ...loggedAccounts];

        localStorage.setItem('loggedAccountsInfo', JSON.stringify(nextLoggedAccounts));
      }
    },
    [changeLanguage, ensureSitesPersistence, redirectToLogin],
  );

  React.useEffect(() => {
    if (!cookies.userInfo) {
      redirectToLogin();
      return;
    }

    if (hasFetchedPermissionsRef.current) {
      return;
    }

    hasFetchedPermissionsRef.current = true;
    startLoading();

    updateSitesAndPermissions(cookies.userInfo)
      .catch(() => {
        redirectToLogin();
      })
      .finally(() => {
        stopLoading();
      });
  }, [
    cookies.userInfo,
    redirectToLogin,
    startLoading,
    stopLoading,
    updateSitesAndPermissions,
  ]);

  React.useEffect(() => {
    verifyConnection(cookies.userInfo, cookies.permissions, cookies.company);
  }, [cookies.company, cookies.permissions, cookies.userInfo, verifyConnection]);

  return (
    <HorizontalLayout>
      <Outlet />
    </HorizontalLayout>
  );
}
