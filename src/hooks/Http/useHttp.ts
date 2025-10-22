import React from 'react';

import {
  FetchAdapter,
  type HttpClient,
  type HttpClientOptions,
  type HttpResponse,
  HttpError,
} from '@/http';
import sysFunctions from '@/utils/functions';

import type { UseHttpOptions, HttpMethodWithData, HttpMethodWithoutData, RequestId } from './types';

const httpClient: HttpClient = new FetchAdapter();

const buildFullUrl = (baseURL: string | undefined, url: string): string => {
  if (url.startsWith('http://') || url.startsWith('https://')) {
    return url;
  }

  if (!baseURL) {
    return url;
  }

  const normalizedBaseURL = baseURL.endsWith('/') ? baseURL : `${baseURL}/`;
  const normalizedUrl = url.startsWith('/') ? url.substring(1) : url;

  return `${normalizedBaseURL}${normalizedUrl}`;
};

export const useHttp = (options?: UseHttpOptions) => {
  const {
    baseURL = import.meta.env.VITE_API_BASE_URL,
    requestInterceptor,
    responseInterceptor,
  } = options || {};

  const controllersMapRef = React.useRef<Map<RequestId, AbortController>>(new Map());

  React.useMemo(() => {
    if (requestInterceptor) {
      httpClient.setRequestInterceptor(requestInterceptor);
    }

    if (responseInterceptor) {
      httpClient.setResponseInterceptor(responseInterceptor);
    }
  }, [requestInterceptor, responseInterceptor]);

  const generateRequestId = React.useCallback((): RequestId => {
    return Math.random().toString(36).substring(2, 11);
  }, []);

  const createController = React.useCallback((requestId: RequestId) => {
    const controller = httpClient.createAbortController();
    controllersMapRef.current.set(requestId, controller);
    return controller;
  }, []);

  const abortRequest = React.useCallback((requestId: RequestId) => {
    const controller = controllersMapRef.current.get(requestId);
    if (controller) {
      controller.abort();
      controllersMapRef.current.delete(requestId);
      return true;
    }
    return false;
  }, []);

  const abortAllRequests = React.useCallback(() => {
    controllersMapRef.current.forEach((controller, id) => {
      controller.abort();
      controllersMapRef.current.delete(id);
    });
  }, []);

  const getActiveRequestIds = React.useCallback((): RequestId[] => {
    return Array.from(controllersMapRef.current.keys());
  }, []);

  const handleRequest = React.useCallback(
    async <T = unknown>(
      method: string,
      url: string,
      data?: unknown,
      options?: HttpClientOptions,
    ): Promise<HttpResponse<T> & { requestId: string }> => {
      const requestId = generateRequestId();
      const fullUrl = buildFullUrl(baseURL, url);
      const controller = createController(requestId);

      try {
        const requestOptions = { ...options, signal: controller.signal };

        const result: HttpResponse<T> = await (data
          ? httpClient[method as 'post' | 'put' | 'patch']<T>(fullUrl, data, requestOptions)
          : httpClient[method as 'get' | 'delete' | 'head' | 'options' | 'connect' | 'trace']<T>(
              fullUrl,
              requestOptions,
            ));

        controllersMapRef.current.delete(requestId);
        return { ...result, requestId };
      } catch (error) {
        controllersMapRef.current.delete(requestId);

        if (error instanceof HttpError && error.name === 'HttpError') {
          sysFunctions.devLogError('HTTP Error occurred', error.inspect());
        }

        if (error instanceof Error && error.name === 'AbortError') {
          throw new Error(`Request ${requestId} was aborted`);
        }
        throw error;
      }
    },
    [baseURL, createController, generateRequestId],
  );

  const createMethodWithoutData = React.useCallback(
    (method: 'get' | 'delete' | 'head' | 'options' | 'connect' | 'trace'): HttpMethodWithoutData =>
      <T = unknown>(url: string, options?: HttpClientOptions) =>
        handleRequest<T>(method, url, undefined, options),
    [handleRequest],
  );

  const createMethodWithData = React.useCallback(
    (method: 'post' | 'put' | 'patch'): HttpMethodWithData =>
      <T = unknown>(url: string, data?: unknown, options?: HttpClientOptions) =>
        handleRequest<T>(method, url, data, options),
    [handleRequest],
  );

  React.useEffect(() => {
    return () => {
      abortAllRequests();
    };
  }, []);

  const httpMethods = React.useMemo(
    () => ({
      get: createMethodWithoutData('get'),
      delete: createMethodWithoutData('delete'),
      head: createMethodWithoutData('head'),
      options: createMethodWithoutData('options'),
      connect: createMethodWithoutData('connect'),
      trace: createMethodWithoutData('trace'),

      post: createMethodWithData('post'),
      put: createMethodWithData('put'),
      patch: createMethodWithData('patch'),
    }),
    [createMethodWithoutData, createMethodWithData],
  );

  return {
    ...httpMethods,
    abortRequest,
    abortAllRequests,
    getActiveRequestIds,
  };
};
