import type { HttpClientOptions, RequestInterceptor, ResponseInterceptor } from '@/http/types';
import { Cookies } from 'react-cookie';

const cookies = new Cookies();

const resolveMyIndApiBase = (): string => {
  const origin = window.location.origin;
  const isProd = origin.includes('indsiders.com') && !origin.includes('dev') && !origin.includes('homolog');
  const isHomolog = origin.includes('homolog');
  const isLocalhost = origin.includes('localhost');

  if (isProd) return 'https://api-v2.indsiders.com';
  if (isHomolog) return 'https://app-indsiders-api-homolog.azurewebsites.net';
  if (isLocalhost) return 'http://localhost:51686';
  return 'https://app-indsiders-api-dev.azurewebsites.net';
};

const requestInterceptor: RequestInterceptor = (url, options) => {
  const configuredBase = (import.meta as any).env?.VITE_API_BASE_URL || '';
  const baseURL: string = configuredBase || resolveMyIndApiBase();
  const isAbsolute = /^https?:\/\//i.test(url);
  const normalizedBase = baseURL.replace(/\/$/, '');
  const finalUrl = isAbsolute || !normalizedBase ? url : `${normalizedBase}${url.startsWith('/') ? '' : '/'}${url}`;

  const userInfo = cookies.get('userInfo');
  const accessToken = userInfo?.temporaryToken;

  const defaultHeaders = {
    'Content-Type': 'application/json',
    Accept: 'application/json',
  };

  const authHeaders: Record<string, string> = accessToken
    ? { Authorization: `Bearer ${accessToken}` }
    : {};

  return {
    url: finalUrl,
    options: {
      ...options,
      headers: {
        ...defaultHeaders,
        ...authHeaders,
        ...options.headers,
      },
    } as HttpClientOptions,
  };
};

const responseInterceptor: ResponseInterceptor = (response) => {
  return response;
};

export { requestInterceptor, responseInterceptor };
