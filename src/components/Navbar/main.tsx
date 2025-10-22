import React from 'react';
import { useNavigate } from 'react-router-dom';
import { IconView } from '@/components/IconView';
import { useEnvironmentLinks } from './useEnvironmentLinks';
import { useSitesSelector, getSiteIdentifier } from './useSitesSelector';
import { useCookies } from 'react-cookie';
import { useTranslation } from '@/hooks';
import type { SupportedLanguages } from '@/locales/types';
import type {
  PermissionNode,
  PermissionOption,
  PermissionsCookie,
  UserData,
  UserInfoCookie,
} from '@/router/ProtectRoutes/types';
import type { NavbarProps } from './types';
import './styles.scss';

type SiteOption = { id: string; text: string };
type UserInfo = { fullName: string; initials: string; email?: string; photo?: string };
type LanguageOption = { code: SupportedLanguages; label: string; flag: string };

const LANGUAGE_STORAGE_KEY = 'language';
const DEFAULT_USER_INFO: UserInfo = { fullName: 'Usuario', initials: 'US' };
const LANGUAGE_OPTIONS: LanguageOption[] = [
  { code: 'pt-BR', label: 'Portuguese (BR)', flag: 'BR' },
  { code: 'en-US', label: 'English (US)', flag: 'US' },
];
const TARGET_PERMISSION_NAME = 'myforecast';
const DEFAULT_ICON_LIBRARY = 'icons';
const DEFAULT_ICON_NAME = 'apps';
const ICON_OPTION_KEYS = ['icon', 'iconName', 'icon_name', 'iconSlug'];
const ICON_LIBRARY_KEYS = ['iconLibrary', 'icon_library', 'iconCollection', 'iconSet'];
const URL_OPTION_KEYS = ['url', 'href', 'link', 'route', 'path', 'redirect', 'to'];
const ORDER_OPTION_KEYS = ['order', 'sequence', 'position', 'index', 'priority'];

type AppModule = {
  id: string;
  label: string;
  iconName: string;
  iconLibrary: string;
  url?: string;
  order?: number;
  isGenericIcon?: boolean;
  moduleKey?: string;
};

const toStringValue = (value: unknown): string | undefined => {
  if (typeof value === 'string') {
    return value.trim() || undefined;
  }

  if (typeof value === 'number' && Number.isFinite(value)) {
    return String(value);
  }

  return undefined;
};

const extractOptionString = (
  option: PermissionOption | undefined,
  keys: string[],
  visitedOptions = new WeakSet<PermissionOption>(),
): string | undefined => {
  if (!option || typeof option !== 'object') {
    return undefined;
  }

  if (visitedOptions.has(option)) {
    return undefined;
  }

  const record = option as Record<string, unknown>;
  visitedOptions.add(option);

  for (const key of keys) {
    const direct = toStringValue(record[key]);
    if (direct) {
      return direct;
    }
  }

  const aliases = ['key', 'name', 'field', 'type'];
  const aliasKey = aliases
    .map((alias) => (typeof record[alias] === 'string' ? (record[alias] as string) : undefined))
    .find((alias): alias is string => !!alias && keys.includes(alias));

  if (aliasKey) {
    const aliasValue =
      toStringValue(record.value) ??
      (Array.isArray(record.value)
        ? record.value
            .map((item) => toStringValue(item))
            .find((value): value is string => value !== undefined)
        : undefined);

    if (aliasValue) {
      return aliasValue;
    }
  }

  if (Array.isArray(record.options)) {
    for (const nestedOption of record.options as PermissionOption[]) {
      const nestedValue = extractOptionString(nestedOption, keys, visitedOptions);
      if (nestedValue) {
        return nestedValue;
      }
    }
  }

  return undefined;
};

const getOptionValue = (options: PermissionOption[] | undefined, keys: string[]): string | undefined => {
  if (!Array.isArray(options)) {
    return undefined;
  }

  const visitedOptions = new WeakSet<PermissionOption>();

  for (const option of options) {
    const value = extractOptionString(option, keys, visitedOptions);
    if (value) {
      return value;
    }
  }

  return undefined;
};

const getModuleEnvironmentLinks = (): Record<string, string> => {
  const defaultLinks = {
    mysfc: 'https://mysfc-dev.indsiders.com/',
    myconnect: 'https://myconnect-dev.indsiders.com/',
    myconfig: 'https://myconfig-dev.indsiders.com/',
    mydashboard: 'https://mydashboard-dev.indsiders.com/',
    myplan: 'https://myplan-dev.indsiders.com/',
    myforecast: 'https://myforecast-dev.indsiders.com/',
  };

  if (typeof window === 'undefined') {
    return defaultLinks;
  }

  const origin = window.location.origin;
  const isProd =
    origin.includes('indsiders.com') &&
    !origin.includes('dev') &&
    !origin.includes('homolog');
  const isHomolog = origin.includes('homolog');
  const isLocalhost = origin.includes('localhost');

  if (isProd) {
    return {
      mysfc: 'https://mysfc-v2.indsiders.com/',
      myconnect: 'https://myconnect-v2.indsiders.com/',
      myconfig: 'https://myconfig-v2.indsiders.com/',
      mydashboard: 'https://mydashboard-v2.indsiders.com/',
      myplan: 'https://myplan-v2.indsiders.com/',
      myforecast: 'https://myforecast-v2.indsiders.com/',
    };
  }

  if (isHomolog) {
    return {
      mysfc: 'https://mysfc-homolog.indsiders.com/',
      myconnect: 'https://myconnect-homolog.indsiders.com/',
      myconfig: 'https://myconfig-homolog.indsiders.com/',
      mydashboard: 'https://mydashboard-homolog.indsiders.com/',
      myplan: 'https://myplan-homolog.indsiders.com/',
      myforecast: 'https://myforecast-homolog.indsiders.com/',
    };
  }

  if (isLocalhost) {
    return {
      mysfc: 'http://localhost:8081/',
      myconnect: 'http://localhost:8082/',
      myconfig: 'http://localhost:8082/',
      mydashboard: 'http://localhost:8081/',
      myplan: 'http://localhost:8084/',
      myforecast: 'http://localhost:8084/',
    };
  }

  return defaultLinks;
};

const collectAppModules = (nodes: PermissionNode[] | undefined): AppModule[] => {
  if (!Array.isArray(nodes)) {
    return [];
  }

  const modules: AppModule[] = [];
  const seenIds = new Set<string>();
  const visitedNodes = new WeakSet<PermissionNode>();

  const visit = (list: PermissionNode[] | undefined) => {
    if (!Array.isArray(list)) {
      return;
    }

    list.forEach((node) => {
      if (!node || typeof node !== 'object') {
        return;
      }

      if (visitedNodes.has(node)) {
        return;
      }

      visitedNodes.add(node);

      const iconFromOptions = getOptionValue(node.options, ICON_OPTION_KEYS) ?? undefined;
      const iconLibraryFromOptions =
        getOptionValue(node.options, ICON_LIBRARY_KEYS) ?? DEFAULT_ICON_LIBRARY;
      const url = getOptionValue(node.options, URL_OPTION_KEYS) ?? undefined;
      const orderRaw = getOptionValue(node.options, ORDER_OPTION_KEYS);
      const order = orderRaw !== undefined ? Number(orderRaw) : undefined;

      const label =
        (typeof node.displayName === 'string' && node.displayName.trim()) ||
        (typeof node.name === 'string' && node.name.trim()) ||
        undefined;

      const moduleKey =
        typeof node.name === 'string' && node.name.trim() ? node.name.trim().toLowerCase() : undefined;

      const id =
        (typeof node.name === 'string' && node.name.trim()) ||
        (node.id !== undefined ? String(node.id) : undefined) ||
        label;

      const type = typeof node.type === 'string' ? node.type.toLowerCase() : '';
      const isSystem = type === 'system';

      const shouldInclude = label && id && isSystem;

      if (shouldInclude && !seenIds.has(id)) {
        modules.push({
          id,
          label,
          iconName: iconFromOptions ?? DEFAULT_ICON_NAME,
          iconLibrary: iconLibraryFromOptions,
          url,
          order: Number.isFinite(order) ? order : undefined,
          isGenericIcon: !iconFromOptions,
          moduleKey,
        });
        seenIds.add(id);
      }

      if (Array.isArray(node.children) && node.children.length > 0 && node.children !== list) {
        visit(node.children);
      }
    });
  };

  visit(nodes);

  modules.sort((a, b) => {
    const orderA = a.order ?? Number.MAX_SAFE_INTEGER;
    const orderB = b.order ?? Number.MAX_SAFE_INTEGER;

    if (orderA !== orderB) {
      return orderA - orderB;
    }

    return a.label.localeCompare(b.label);
  });

  return modules;
};

type CookiesShape = {
  userInfo?: UserInfoCookie;
  permissions?: PermissionsCookie;
};

const SUPPORTED_LANGUAGE_CODES = new Set<SupportedLanguages>(
  LANGUAGE_OPTIONS.map((option) => option.code),
);

const getCookieOptions = () => {
  if (typeof window === 'undefined') {
    return { path: '/' } as const;
  }

  return window.location.hostname.includes('indsiders.com')
    ? ({ path: '/', domain: 'indsiders.com' } as const)
    : ({ path: '/' } as const);
};

const getStoredUserData = (): Partial<UserData> | null => {
  if (typeof window === 'undefined') {
    return null;
  }

  const raw = window.localStorage.getItem('userData');
  if (!raw) {
    return null;
  }

  try {
    return JSON.parse(raw) as Partial<UserData> & Record<string, unknown>;
  } catch {
    return null;
  }
};

const getInitialsFromName = (name: string): string => {
  const normalized = name.trim();
  if (!normalized) {
    return DEFAULT_USER_INFO.initials;
  }

  const parts = normalized.split(/\s+/).filter(Boolean);
  if (parts.length === 1) {
    return parts[0].slice(0, 2).toUpperCase();
  }

  const first = parts[0]?.[0] ?? '';
  const last = parts[parts.length - 1]?.[0] ?? '';

  return `${first}${last}`.toUpperCase();
};

const deriveUserInfo = (cookieUserData: Partial<UserData> | null | undefined): UserInfo => {
  const storedUserData = getStoredUserData();
  const baseData = cookieUserData ?? storedUserData;

  if (!baseData) {
    return DEFAULT_USER_INFO;
  }

  const firstName = typeof baseData.first_name === 'string' ? baseData.first_name : '';
  const lastName = typeof baseData.last_name === 'string' ? baseData.last_name : '';
  const fallbackName =
    (typeof (baseData as any).name === 'string' && (baseData as any).name) ||
    (typeof baseData.email === 'string' && baseData.email) ||
    DEFAULT_USER_INFO.fullName;

  const fullName = [firstName, lastName].filter(Boolean).join(' ') || fallbackName;
  const email = typeof baseData.email === 'string' ? baseData.email : undefined;
  const photo =
    typeof baseData.photo === 'string'
      ? baseData.photo
      : typeof (baseData as any).avatar === 'string'
        ? (baseData as any).avatar
        : undefined;

  const initials = getInitialsFromName(fullName);

  return {
    fullName,
    initials,
    email,
    photo,
  };
};

const getCompanyPrefix = (): string => {
  if (typeof window === 'undefined') {
    return '';
  }

  const raw = window.localStorage.getItem('prefix');
  if (!raw) {
    return '';
  }

  return raw.trim().replace(/^\/+|\/+$/g, '');
};

const resolveExternalUrl = (baseUrl: string | undefined, path: string) => {
  if (!baseUrl) {
    if (typeof window === 'undefined') {
      return path;
    }

    const normalizedPath = path.startsWith('/') ? path : `/${path}`;
    return `${window.location.origin}${normalizedPath}`;
  }

  try {
    return new URL(path, baseUrl).toString();
  } catch {
    const normalizedBase = baseUrl.endsWith('/') ? baseUrl : `${baseUrl}/`;
    const sanitizedPath = path.startsWith('/') ? path.slice(1) : path;
    return `${normalizedBase}${sanitizedPath}`;
  }
};

const Navbar: React.FC<NavbarProps> = ({ onToggleSidebar, isSidebarOpen }) => {
  const navigate = useNavigate();
  const { myIndLink } = useEnvironmentLinks();
  const { sites, selectedSiteId, handleSelectSite } = useSitesSelector();
  const [
    { userInfo: cookieUserInfo, permissions: cookiePermissions },
    setCookie,
    removeCookie,
  ] = useCookies<'userInfo' | 'permissions', CookiesShape>(['userInfo', 'permissions']);
  const { changeLanguage, getCurrentLanguage } = useTranslation();

  const [currentLanguage, setCurrentLanguage] = React.useState<SupportedLanguages>(() =>
    getCurrentLanguage(),
  );
  const [userInfo, setUserInfo] = React.useState<UserInfo>(() =>
    deriveUserInfo(cookieUserInfo?.userData ?? null),
  );
  const [companyPrefix, setCompanyPrefix] = React.useState(() => getCompanyPrefix());
  const [isEnvironmentMenuOpen, setIsEnvironmentMenuOpen] = React.useState(false);
  const [isAccountMenuOpen, setIsAccountMenuOpen] = React.useState(false);
  const [isAppsMenuOpen, setIsAppsMenuOpen] = React.useState(false);
  const [isLanguageDropdownOpen, setIsLanguageDropdownOpen] = React.useState(false);

  const environmentRef = React.useRef<HTMLDivElement | null>(null);
  const accountRef = React.useRef<HTMLDivElement | null>(null);
  const appsRef = React.useRef<HTMLDivElement | null>(null);
  const languageRef = React.useRef<HTMLDivElement | null>(null);

  const cookieOptions = React.useMemo(() => getCookieOptions(), []);
  const moduleEnvironmentLinks = React.useMemo(() => getModuleEnvironmentLinks(), []);
  const appsModules = React.useMemo(() => {
    const permissionsList = cookiePermissions?.permissions;
    if (!Array.isArray(permissionsList) || permissionsList.length === 0) {
      return [];
    }

    const targetPermission =
      permissionsList.find((permission) => {
        const name = typeof permission?.name === 'string' ? permission.name.toLowerCase() : '';
        return name === TARGET_PERMISSION_NAME;
      }) ?? null;

    const modulesFromTarget = collectAppModules(targetPermission?.children);
    if (modulesFromTarget.length > 0) {
      return modulesFromTarget;
    }

    return collectAppModules(permissionsList);
  }, [cookiePermissions]);

const modulesMenuItems = React.useMemo(() => {
    const items = [...appsModules];

    if (myIndLink) {
      items.unshift({
        id: 'module-home-myind',
        label: 'MyInd',
        iconName: 'home-icon',
        iconLibrary: 'outline',
        url: myIndLink,
        isGenericIcon: false,
        moduleKey: 'myind',
      });
    }

    return items.map((module) => {
      const moduleKey = module.moduleKey?.toLowerCase();
      const fallbackUrl = moduleKey ? moduleEnvironmentLinks[moduleKey] : undefined;
      const fallbackIcon = (() => {
        switch (moduleKey) {
          case 'mysfc':
            return { library: 'modules', name: 'mysfc' };
          case 'myconnect':
            return { library: 'modules', name: 'myconnect' };
          case 'myconfig':
            return { library: 'modules', name: 'myconfig' };
          case 'mydashboard':
            return { library: 'modules', name: 'mydashboard' };
          case 'myplan':
            return { library: 'modules', name: 'myplan' };
          case 'myforecast':
            return { library: 'modules', name: 'myforecast' };
          case 'myind':
            return { library: 'modules', name: 'myind' };
          default:
            return { library: DEFAULT_ICON_LIBRARY, name: DEFAULT_ICON_NAME };
        }
      })();

      const resolvedIconLibrary =
        (module.iconLibrary && module.iconLibrary.trim()) || fallbackIcon.library;
      const resolvedIconName =
        (module.iconName && module.iconName.trim()) || fallbackIcon.name;

      return {
        ...module,
        url: module.url ?? fallbackUrl,
        iconLibrary: resolvedIconLibrary,
        iconName: resolvedIconName,
        isGenericIcon: false,
      };
    });
  }, [appsModules, moduleEnvironmentLinks, myIndLink]);

const selectedLanguageOption = React.useMemo(() => {
    return LANGUAGE_OPTIONS.find((option) => option.code === currentLanguage) ?? LANGUAGE_OPTIONS[0];
  }, [currentLanguage]);

  React.useEffect(() => {
    setUserInfo(deriveUserInfo(cookieUserInfo?.userData ?? null));
    setCompanyPrefix(getCompanyPrefix());
  }, [cookieUserInfo]);

  React.useEffect(() => {
    setCurrentLanguage(getCurrentLanguage());
  }, [getCurrentLanguage]);

  React.useEffect(() => {
    const handleStorage = (event: StorageEvent) => {
      if (event.key === 'userData') {
        setUserInfo(deriveUserInfo(cookieUserInfo?.userData ?? null));
      }

      if (event.key === 'prefix') {
        setCompanyPrefix(getCompanyPrefix());
      }

      if (event.key === LANGUAGE_STORAGE_KEY && typeof event.newValue === 'string') {
        if (SUPPORTED_LANGUAGE_CODES.has(event.newValue as SupportedLanguages)) {
          setCurrentLanguage(event.newValue as SupportedLanguages);
        }
      }
    };

    window.addEventListener('storage', handleStorage);
    return () => window.removeEventListener('storage', handleStorage);
  }, [cookieUserInfo]);

  React.useEffect(() => {
    const handleGlobalClick = (event: MouseEvent) => {
      const target = event.target as Node | null;

      if (
        isAppsMenuOpen &&
        appsRef.current &&
        target &&
        !appsRef.current.contains(target)
      ) {
        setIsAppsMenuOpen(false);
      }

      if (
        isEnvironmentMenuOpen &&
        environmentRef.current &&
        target &&
        !environmentRef.current.contains(target)
      ) {
        setIsEnvironmentMenuOpen(false);
      }

      if (
        isAccountMenuOpen &&
        accountRef.current &&
        target &&
        !accountRef.current.contains(target)
      ) {
        setIsAccountMenuOpen(false);
        setIsLanguageDropdownOpen(false);
      }

      if (
        isLanguageDropdownOpen &&
        languageRef.current &&
        target &&
        !languageRef.current.contains(target)
      ) {
        setIsLanguageDropdownOpen(false);
      }
    };

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setIsEnvironmentMenuOpen(false);
        setIsAccountMenuOpen(false);
        setIsAppsMenuOpen(false);
        setIsLanguageDropdownOpen(false);
      }
    };

    document.addEventListener('mousedown', handleGlobalClick);
    document.addEventListener('keydown', handleKeyDown);

    return () => {
      document.removeEventListener('mousedown', handleGlobalClick);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [isAppsMenuOpen, isEnvironmentMenuOpen, isAccountMenuOpen, isLanguageDropdownOpen]);

  const buildPrefixedPath = React.useCallback(
    (path: string) => {
      const sanitized = path.startsWith('/') ? path.slice(1) : path;

      if (!sanitized) {
        return companyPrefix ? `/${companyPrefix}` : '/';
      }

      if (!companyPrefix) {
        return `/${sanitized}`;
      }

      return `/${companyPrefix}/${sanitized}`;
    },
    [companyPrefix],
  );

  const siteOptions = React.useMemo<SiteOption[]>(() => {
    return sites
      .map((site, index) => {
        const id = getSiteIdentifier(site);
        if (!id) {
          return null;
        }

        const text =
          (typeof site.displayName === 'string' && site.displayName) ||
          (typeof site.name === 'string' && site.name) ||
          (typeof (site as any).description === 'string' && (site as any).description) ||
          `Site ${index + 1}`;

        return { id, text };
      })
      .filter((option): option is SiteOption => option !== null);
  }, [sites]);

  const selectedSiteLabel = React.useMemo(() => {
    const selected = siteOptions.find((option) => option.id === selectedSiteId);
    if (selected) {
      return selected.text;
    }

    return siteOptions[0]?.text ?? 'Selecionar unidade';
  }, [siteOptions, selectedSiteId]);

const handleToggleAppsMenu = React.useCallback(() => {
    setIsAppsMenuOpen((prev) => {
      const next = !prev;
      if (next) {
        setIsEnvironmentMenuOpen(false);
        setIsAccountMenuOpen(false);
        setIsLanguageDropdownOpen(false);
      }
      return next;
    });
  }, []);

  const handleToggleEnvironmentMenu = React.useCallback(() => {
    if (siteOptions.length === 0) {
      return;
    }

    setIsAppsMenuOpen(false);
    setIsEnvironmentMenuOpen((prev) => !prev);
  }, [siteOptions.length]);

  const handleModuleClick = React.useCallback(
    (module: AppModule) => {
      const moduleKey = module.moduleKey?.toLowerCase();
      if (moduleKey === 'myforecast') {
        setIsAppsMenuOpen(false);
        navigate('/forecast');
        return;
      }

      const rawUrl = module.url?.trim();
      if (!rawUrl) {
        return;
      }

      setIsAppsMenuOpen(false);
      const destination = resolveExternalUrl(myIndLink, rawUrl);
      window.location.href = destination;
    },
    [myIndLink, navigate],
  );

  const handleSelectSiteOption = React.useCallback(
    (siteId: string) => {
      handleSelectSite(siteId);
      setIsEnvironmentMenuOpen(false);

      if (cookieUserInfo) {
        const selectedSite = sites.find((site) => getSiteIdentifier(site) === siteId) ?? null;
        const nextUserInfo: UserInfoCookie = {
          ...cookieUserInfo,
          currentSite: selectedSite,
        };

        setCookie('userInfo', nextUserInfo, cookieOptions);
      }
    },
    [cookieUserInfo, cookieOptions, handleSelectSite, setCookie, sites],
  );

  const handleSupportClick = React.useCallback(() => {
    window.location.href = resolveExternalUrl(myIndLink, buildPrefixedPath('support'));
  }, [buildPrefixedPath, myIndLink]);

  const handleMyAccountClick = React.useCallback(() => {
    setIsLanguageDropdownOpen(false);
    setIsAccountMenuOpen(false);
    window.location.href = resolveExternalUrl(myIndLink, buildPrefixedPath('account'));
  }, [buildPrefixedPath, myIndLink]);

  const handleLogoutClick = React.useCallback(() => {
    setIsLanguageDropdownOpen(false);
    setIsAccountMenuOpen(false);

    localStorage.removeItem('refreshToken');
    localStorage.removeItem('userData');
    localStorage.removeItem('temporary_token');
    localStorage.removeItem('accessToken');
    localStorage.removeItem('prefix');

    removeCookie('userInfo', cookieOptions);

    window.location.href = resolveExternalUrl(myIndLink, buildPrefixedPath('logout'));
  }, [buildPrefixedPath, cookieOptions, myIndLink, removeCookie]);

  const handleToggleAccountMenu = React.useCallback(() => {
    setIsAppsMenuOpen(false);
    setIsAccountMenuOpen((prev) => !prev);
    setIsLanguageDropdownOpen(false);
  }, []);

  const handleToggleLanguageDropdown = React.useCallback(() => {
    setIsLanguageDropdownOpen((prev) => !prev);
  }, []);

  const handleSelectLanguage = React.useCallback(
    (language: SupportedLanguages) => {
      if (language === currentLanguage) {
        setIsLanguageDropdownOpen(false);
        setIsAccountMenuOpen(false);
        return;
      }

      changeLanguage(language);
      setCurrentLanguage(language);
      localStorage.setItem(LANGUAGE_STORAGE_KEY, language);

      if (cookieUserInfo) {
        const nextUserInfo: UserInfoCookie = {
          ...cookieUserInfo,
          language,
        };
        setCookie('userInfo', nextUserInfo, cookieOptions);
      }

      setIsLanguageDropdownOpen(false);
      setIsAccountMenuOpen(false);
    },
    [changeLanguage, cookieOptions, cookieUserInfo, currentLanguage, setCookie],
  );

  const environmentButtonClassName = isEnvironmentMenuOpen
    ? 'navbar__environment-trigger-icon --open'
    : 'navbar__environment-trigger-icon';

  return (
    <nav className="navbar">
      <div className="navbar__left">
        <button
          type="button"
          className="navbar__hamburger"
          onClick={onToggleSidebar}
          aria-label="Toggle sidebar"
          aria-pressed={isSidebarOpen}
        >
          <IconView
            library="pages"
            name="menu-icon"
            nativeSvgProps={{ className: 'navbar__hamburger-icon' }}
          />
        </button>

        <div className="navbar__logo">
          <IconView
            library="icons"
            name="myforecast"
            nativeSvgProps={{ className: 'navbar__logo-icon' }}
          />
        </div>
      </div>

      <div className="navbar__right">
        <div className="navbar__environment" ref={environmentRef}>
          <button
            type="button"
            className="navbar__environment-trigger"
            onClick={handleToggleEnvironmentMenu}
            aria-haspopup="menu"
            aria-expanded={isEnvironmentMenuOpen}
            disabled={siteOptions.length === 0}
          >
            <span className="navbar__environment-trigger-text">{selectedSiteLabel}</span>
            <IconView
              library="icons"
              name="arrow-down-large-dark"
              nativeSvgProps={{ className: environmentButtonClassName }}
            />
          </button>

          {isEnvironmentMenuOpen && (
            <div className="navbar__environment-menu" role="menu">
              <div className="navbar__environment-menu-header">Minhas Unidades</div>
              <ul className="navbar__environment-menu-list">
                {siteOptions.map((option) => (
                  <li key={option.id}>
                    <button
                      type="button"
                      className="navbar__environment-menu-item"
                      onClick={() => handleSelectSiteOption(option.id)}
                    >
                      {option.text}
                    </button>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>

        <div className="navbar__actions">
          <div className="navbar__apps" ref={appsRef}>
            <button
              type="button"
              className="navbar__action-button"
              aria-label="Modulos"
              title="Modulos"
              aria-haspopup="menu"
              aria-expanded={isAppsMenuOpen}
              onClick={handleToggleAppsMenu}
            >
              <IconView
                library="icons"
                name="apps"
                nativeSvgProps={{ className: 'navbar__action-button-icon' }}
              />
            </button>

            {isAppsMenuOpen && (
              <div className="navbar__apps-menu" role="menu">
                <div className="navbar__apps-menu-header">
                  <span className="navbar__apps-menu-title">Modulos</span>
                </div>

                <div className="navbar__apps-menu-grid">
                  {modulesMenuItems.length > 0 ? (
                    modulesMenuItems.map((app) => {
                      const fallbackIcon = (() => {
                        switch (app.moduleKey) {
                          case 'mysfc':
                            return { library: 'modules', name: 'mysfc' };
                          case 'myconnect':
                            return { library: 'modules', name: 'myconnect' };
                          case 'myconfig':
                            return { library: 'modules', name: 'myconfig' };
                          case 'mydashboard':
                            return { library: 'modules', name: 'mydashboard' };
                          case 'myplan':
                            return { library: 'modules', name: 'myplan' };
                          case 'myforecast':
                            return { library: 'modules', name: 'myforecast' };
                          case 'myind':
                            return { library: 'modules', name: 'myind' };
                          default:
                            return { library: DEFAULT_ICON_LIBRARY, name: DEFAULT_ICON_NAME };
                        }
                      })();
                      const resolvedIconLibrary =
                        (app.iconLibrary && app.iconLibrary.trim()) || fallbackIcon.library;
                      const resolvedIconName =
                        (app.iconName && app.iconName.trim()) || fallbackIcon.name;
                      const shouldRenderIcon = Boolean(resolvedIconLibrary && resolvedIconName);
                      const isHomeModule = app.id === 'module-home-myind';
                      const isGenericItem = !shouldRenderIcon;
                      const itemClassName = isHomeModule
                        ? 'navbar__apps-menu-item navbar__apps-menu-item--home'
                        : isGenericItem
                          ? 'navbar__apps-menu-item navbar__apps-menu-item--generic'
                          : 'navbar__apps-menu-item';
                      const ariaLabel = `Abrir modulo: ${app.label}`;
                      const placeholderInitial = app.label?.trim().slice(0, 1).toUpperCase() || '?';

                      return (
                        <button
                          key={app.id}
                          type="button"
                          className={itemClassName}
                          onClick={() => handleModuleClick(app)}
                          aria-label={ariaLabel}
                          title={ariaLabel}
                        >
                          <span className="navbar__apps-menu-icon">
                            {shouldRenderIcon ? (
                              <IconView
                                library={resolvedIconLibrary}
                                name={resolvedIconName}
                                nativeSvgProps={{ className: 'navbar__apps-menu-icon-svg' }}
                              />
                            ) : (
                              <span className="navbar__apps-menu-icon-placeholder">
                                {placeholderInitial}
                              </span>
                            )}
                          </span>
                          <span className="navbar__apps-menu-label">{app.label}</span>
                        </button>
                      );
                    })
                  ) : (
                    <span className="navbar__apps-menu-empty">Nenhum modulo disponivel</span>
                  )}
                </div>
              </div>
            )}
          </div>

          <button
            type="button"
            className="navbar__action-button"
            aria-label="Support"
            onClick={handleSupportClick}
          >
            <IconView
              library="icons"
              name="headset-icon"
              nativeSvgProps={{ className: 'navbar__action-button-icon' }}
            />
          </button>

          <div className="navbar__account" ref={accountRef}>
            <button
              type="button"
              className="navbar__account-trigger"
              onClick={handleToggleAccountMenu}
              aria-haspopup="menu"
              aria-expanded={isAccountMenuOpen}
            >
              {userInfo.photo ? (
                <img
                  src={userInfo.photo}
                  alt={userInfo.fullName}
                  className="navbar__account-trigger-avatar"
                />
              ) : (
                <span className="navbar__account-trigger-initials">{userInfo.initials}</span>
              )}
            </button>

            {isAccountMenuOpen && (
              <div className="navbar__account-menu" role="menu">
                <div className="navbar__account-menu-user">
                  <div className="navbar__account-menu-user-avatar">
                    {userInfo.photo ? (
                      <img src={userInfo.photo} alt={userInfo.fullName} />
                    ) : (
                      <span>{userInfo.initials}</span>
                    )}
                  </div>

                  <div className="navbar__account-menu-user-info">
                    <span className="navbar__account-menu-user-name">{userInfo.fullName}</span>
                    {userInfo.email && (
                      <span className="navbar__account-menu-user-email">{userInfo.email}</span>
                    )}
                  </div>
                </div>

                <div className="navbar__account-menu-section">
                  <span className="navbar__account-menu-section-title">Conta</span>
                  <button
                    type="button"
                    className="navbar__account-menu-item"
                    onClick={handleMyAccountClick}
                  >
                    <span className="navbar__account-menu-item-icon">
                      <IconView
                        library="icons"
                        name="profile-icon"
                        nativeSvgProps={{ className: 'navbar__account-menu-item-icon-svg' }}
                      />
                    </span>
                    <span className="navbar__account-menu-item-label">Minha Conta</span>
                  </button>
                  <button
                    type="button"
                    className="navbar__account-menu-item"
                    onClick={handleLogoutClick}
                  >
                    <span className="navbar__account-menu-item-icon">
                      <IconView
                        library="icons"
                        name="exit-icon"
                        nativeSvgProps={{ className: 'navbar__account-menu-item-icon-svg' }}
                      />
                    </span>
                    <span className="navbar__account-menu-item-label">Sair</span>
                  </button>
                </div>

                <div className="navbar__account-menu-section">
                  <span className="navbar__account-menu-section-title">Idioma</span>

                  <div className="navbar__account-menu-language" ref={languageRef}>
                    <button
                      type="button"
                      className={`navbar__account-menu-language-trigger${
                        isLanguageDropdownOpen ? ' --open' : ''
                      }`}
                      onClick={handleToggleLanguageDropdown}
                      aria-haspopup="listbox"
                      aria-expanded={isLanguageDropdownOpen}
                    >
                      <span className="navbar__account-menu-language-trigger-flag">
                        <IconView
                          library="icons"
                          name={selectedLanguageOption.code === 'pt-BR' ? 'brazil-flag' : 'usa-flag'}
                          nativeSvgProps={{ className: 'navbar__account-menu-language-flag-icon' }}
                        />
                      </span>
                      <span className="navbar__account-menu-language-trigger-label">
                        {selectedLanguageOption.label}
                      </span>
                      <IconView
                        library="icons"
                        name="arrow-down-large-dark"
                        nativeSvgProps={{ className: 'navbar__account-menu-language-trigger-icon' }}
                      />
                    </button>

                    {isLanguageDropdownOpen && (
                      <div
                        className="navbar__account-menu-language-dropdown"
                        role="listbox"
                      >
                        {LANGUAGE_OPTIONS.map((language) => {
                          const isActive = currentLanguage === language.code;
                          const flagIcon = language.code === 'pt-BR' ? 'brazil-flag' : 'usa-flag';

                          return (
                            <button
                              type="button"
                              key={language.code}
                              className={`navbar__account-menu-language-option${
                                isActive ? ' --active' : ''
                              }`}
                              onClick={() => handleSelectLanguage(language.code)}
                              role="option"
                              aria-selected={isActive}
                            >
                              <span className="navbar__account-menu-language-option-flag">
                                <IconView
                                  library="icons"
                                  name={flagIcon}
                                  nativeSvgProps={{ className: 'navbar__account-menu-language-flag-icon' }}
                                />
                              </span>
                              <span className="navbar__account-menu-language-option-label">
                                {language.label}
                              </span>
                            </button>
                          );
                        })}
                      </div>
                    )}
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </nav>
  );
};

Navbar.displayName = 'Navbar';

export default Navbar;



