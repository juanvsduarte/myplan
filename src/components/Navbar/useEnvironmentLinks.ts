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
    };
  }

  if (isHomolog) {
    return {
      myIndLink: 'https://myind-homolog.indsiders.com/',
    };
  }

  if (isLocalhost) {
    return {
      myIndLink: 'http://localhost:8080/',
    };
  }

  return {
    myIndLink: 'https://myind-dev.indsiders.com/',
  };
};

export const useEnvironmentLinks = () => determineEnvironmentLinks();
