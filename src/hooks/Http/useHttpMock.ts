import React from 'react';

import type { HttpClientOptions, HttpResponse } from '@/http';
import type { HttpMethodWithData, HttpMethodWithoutData, RequestId } from './types';
import { resolveMockResponse } from '@/mocks/http';

const genId = (): RequestId => Math.random().toString(36).slice(2, 10);

export const useHttpMock = () => {
  const get: HttpMethodWithoutData = React.useCallback(
    async <T = unknown>(url: string, options?: HttpClientOptions) => {
      const requestId = genId();
      const res = await resolveMockResponse<T>('GET', url, undefined, options);
      const response: HttpResponse<T> & { requestId: string } = {
        ...res,
        requestId,
      };
      return response;
    },
    [],
  );

  const del: HttpMethodWithoutData = React.useCallback(
    async <T = unknown>(url: string, options?: HttpClientOptions) => {
      const requestId = genId();
      const res = await resolveMockResponse<T>('DELETE', url, undefined, options);
      return { ...res, requestId };
    },
    [],
  );

  const head: HttpMethodWithoutData = React.useCallback(
    async <T = unknown>(url: string, options?: HttpClientOptions) => {
      const requestId = genId();
      const res = await resolveMockResponse<T>('HEAD', url, undefined, options);
      return { ...res, requestId };
    },
    [],
  );

  const optionsMethod: HttpMethodWithoutData = React.useCallback(
    async <T = unknown>(url: string, options?: HttpClientOptions) => {
      const requestId = genId();
      const res = await resolveMockResponse<T>('OPTIONS', url, undefined, options);
      return { ...res, requestId };
    },
    [],
  );

  const connect: HttpMethodWithoutData = React.useCallback(
    async <T = unknown>(url: string, options?: HttpClientOptions) => {
      const requestId = genId();
      const res = await resolveMockResponse<T>('CONNECT', url, undefined, options);
      return { ...res, requestId };
    },
    [],
  );

  const trace: HttpMethodWithoutData = React.useCallback(
    async <T = unknown>(url: string, options?: HttpClientOptions) => {
      const requestId = genId();
      const res = await resolveMockResponse<T>('TRACE', url, undefined, options);
      return { ...res, requestId };
    },
    [],
  );

  const post: HttpMethodWithData = React.useCallback(
    async <T = unknown>(url: string, data?: unknown, options?: HttpClientOptions) => {
      const requestId = genId();
      const res = await resolveMockResponse<T>('POST', url, data, options);
      return { ...res, requestId };
    },
    [],
  );

  const put: HttpMethodWithData = React.useCallback(
    async <T = unknown>(url: string, data?: unknown, options?: HttpClientOptions) => {
      const requestId = genId();
      const res = await resolveMockResponse<T>('PUT', url, data, options);
      return { ...res, requestId };
    },
    [],
  );

  const patch: HttpMethodWithData = React.useCallback(
    async <T = unknown>(url: string, data?: unknown, options?: HttpClientOptions) => {
      const requestId = genId();
      const res = await resolveMockResponse<T>('PATCH', url, data, options);
      return { ...res, requestId };
    },
    [],
  );

  const abortRequest = React.useCallback((_requestId: RequestId) => {
    return false;
  }, []);

  const abortAllRequests = React.useCallback(() => {
    return void 0;
  }, []);

  const getActiveRequestIds = React.useCallback((): RequestId[] => {
    return [];
  }, []);

  return {
    get,
    delete: del,
    head,
    options: optionsMethod,
    connect,
    trace,
    post,
    put,
    patch,
    abortRequest,
    abortAllRequests,
    getActiveRequestIds,
  };
};

