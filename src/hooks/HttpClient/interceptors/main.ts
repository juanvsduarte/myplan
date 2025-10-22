import type { HttpClientOptions, RequestInterceptor, ResponseInterceptor } from '@/http/types';
import { Cookies } from 'react-cookie';

const cookies = new Cookies();

const requestInterceptor: RequestInterceptor = (url, options) => {
  const baseURL = import.meta.env.VITE_API_BASE_URL || '';
  const fullUrl = url.startsWith('http') || !baseURL ? url : `${baseURL}${url}`;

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
    url: fullUrl,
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
