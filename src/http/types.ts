export type HttpResponse<T = unknown> = {
  data: T | null;
  status: number;
  statusText: string;
  headers: Record<string, string>;
};

export type HttpErrorJSON = {
  name: string;
  message: string;
  status: number;
  statusText: string;
  data: unknown;
  headers: Record<string, string>;
};

export type HttpErrorInspect = {
  error: string;
  status: number;
  statusText: string;
  data: unknown;
  headers: Record<string, string>;
};

export type HttpClientOptions = {
  headers?: Record<string, string>;
  params?: Record<string, string | number | boolean>;
  timeout?: number;
  body?: unknown;
  signal?: AbortSignal;
  credentials?: 'include' | 'omit' | 'same-origin';
  mode?: 'cors' | 'no-cors' | 'same-origin';
  cache?: 'default' | 'no-store' | 'reload' | 'no-cache' | 'force-cache';
};

export type RequestInterceptorConfig = {
  url: string;
  options: HttpClientOptions;
};

export type RequestInterceptor = (
  url: string,
  options: HttpClientOptions,
) => Promise<RequestInterceptorConfig> | RequestInterceptorConfig;

export type ResponseInterceptor<T = unknown> = (
  response: HttpResponse<T>,
) => Promise<HttpResponse<T>> | HttpResponse<T>;

export interface HttpClient {
  createAbortController: () => AbortController;
  setRequestInterceptor: (interceptor: RequestInterceptor | null) => void;
  setResponseInterceptor: <T = unknown>(interceptor: ResponseInterceptor<T> | null) => void;
  clearInterceptors: () => void;
  get<T>(url: string, options?: HttpClientOptions): Promise<HttpResponse<T>>;
  post<T>(url: string, data?: unknown, options?: HttpClientOptions): Promise<HttpResponse<T>>;
  put<T>(url: string, data?: unknown, options?: HttpClientOptions): Promise<HttpResponse<T>>;
  patch<T>(url: string, data?: unknown, options?: HttpClientOptions): Promise<HttpResponse<T>>;
  delete<T>(url: string, options?: HttpClientOptions): Promise<HttpResponse<T>>;
  head<T>(url: string, options?: HttpClientOptions): Promise<HttpResponse<T>>;
  options<T>(url: string, options?: HttpClientOptions): Promise<HttpResponse<T>>;
  connect<T>(url: string, options?: HttpClientOptions): Promise<HttpResponse<T>>;
  trace<T>(url: string, options?: HttpClientOptions): Promise<HttpResponse<T>>;
}
