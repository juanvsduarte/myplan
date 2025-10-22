import type {
  HttpClientOptions,
  HttpResponse,
  RequestInterceptor,
  ResponseInterceptor,
} from '@/http/types';

export type UseHttpOptions = {
  baseURL?: string;
  requestInterceptor?: RequestInterceptor;
  responseInterceptor?: ResponseInterceptor<unknown> | null;
};

export type HttpMethodWithoutData = <T = unknown>(
  url: string,
  options?: HttpClientOptions,
) => Promise<HttpResponse<T> & { requestId: string }>;

export type HttpMethodWithData = <T = unknown>(
  url: string,
  data?: unknown,
  options?: HttpClientOptions,
) => Promise<HttpResponse<T> & { requestId: string }>;

export type RequestId = string;
