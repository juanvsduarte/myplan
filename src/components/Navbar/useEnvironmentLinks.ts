const determineEnvironmentLinks = () => {
  const origin = window.location.origin;
  const isProd =
    origin.includes('indsiders.com') &&
    !origin.includes('dev') &&
    !origin.includes('homolog');
  const isHomolog = origin.includes('homolog');
  const isLocalhost = origin.includes('localhost');

  if (isProd) {
    return {
      myIndLink: 'https://myind-v2.indsiders.com/',
      myIndApiLink: 'https://api-v2.indsiders.com',
    };
  }

  if (isHomolog) {
    return {
      myIndLink: 'https://myind-homolog.indsiders.com/',
      myIndApiLink: 'https://app-indsiders-api-homolog.azurewebsites.net',
    };
  }

  if (isLocalhost) {
    return {
      myIndLink: 'http://localhost:8080/',
      myIndApiLink: 'http://localhost:51686',
    };
  }

  return {
    myIndLink: 'https://myind-dev.indsiders.com/',
    myIndApiLink: 'https://app-indsiders-api-dev.azurewebsites.net',
  };
};

export const useEnvironmentLinks = () => determineEnvironmentLinks();

export const buildMyIndApiUrl = (path: string) => {
  const { myIndApiLink } = determineEnvironmentLinks() as { myIndApiLink?: string };
  const base = (myIndApiLink ?? '').replace(/\/$/, '');
  const normalizedPath = path.startsWith('/') ? path : `/${path}`;
  return `${base}${normalizedPath}`;
};
