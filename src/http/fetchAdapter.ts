import sysFunctions from '@/utils/functions';

import { HttpError } from './httpError';
import type {
  HttpClient,
  HttpClientOptions,
  HttpResponse,
  RequestInterceptor,
  ResponseInterceptor,
} from './types';
import { logHttpResponse } from './utils';

export class FetchAdapter implements HttpClient {
  private requestInterceptor: RequestInterceptor | null = null;
  private responseInterceptor: ResponseInterceptor<unknown> | null = null;

  createAbortController(): AbortController {
    return new AbortController();
  }

  setRequestInterceptor(interceptor: RequestInterceptor | null) {
    this.requestInterceptor = interceptor;
  }

  setResponseInterceptor<T = unknown>(interceptor: ResponseInterceptor<T> | null) {
    this.responseInterceptor = interceptor as ResponseInterceptor<unknown>;
  }

  clearInterceptors() {
    this.requestInterceptor = null;
    this.responseInterceptor = null;
  }

  private async runRequestInterceptor(url: string, options: HttpClientOptions) {
    if (this.requestInterceptor) {
      return await this.requestInterceptor(url, options);
    }
    return { url, options };
  }

  private async runResponseInterceptor<T>(response: HttpResponse<T>) {
    if (this.responseInterceptor) {
      return await (this.responseInterceptor as ResponseInterceptor<T>)(response);
    }
    return response;
  }

  private async parseResponseData<T>(response: Response): Promise<T | null> {
    try {
      const clone = response.clone();
      const text = await clone.text();
      if (!text || text.trim() === '') {
        return null;
      }

      const contentType = response.headers.get('content-type');

      if (contentType && contentType.includes('application/json')) {
        try {
          return await response.json();
        } catch (error) {
          sysFunctions.devLogError('Erro ao fazer parsing do JSON:', error);
          return null;
        }
      } else {
        const textResult = await response.text();
        return textResult ? (textResult as unknown as T) : null;
      }
    } catch (error) {
      sysFunctions.devLogError('Erro ao processar resposta:', error);
      return null;
    }
  }

  private async request<T>(
    url: string,
    method: string,
    options: HttpClientOptions = {},
  ): Promise<HttpResponse<T>> {
    try {
      const { url: finalUrl, options: finalOptions } = await this.runRequestInterceptor(
        url,
        options,
      );

      const headers = {
        'Content-Type': 'application/json',
        ...finalOptions.headers,
      };

      let requestUrl = finalUrl;
      if (finalOptions.params) {
        const searchParams = new URLSearchParams();
        Object.entries(finalOptions.params).forEach(([key, value]) => {
          searchParams.append(key, String(value));
        });
        requestUrl = `${finalUrl}?${searchParams.toString()}`;
      }

      const requestInit: RequestInit = {
        method,
        headers,
        body: finalOptions.body ? JSON.stringify(finalOptions.body) : undefined,
        signal: finalOptions.signal,
        credentials: finalOptions.credentials,
        mode: finalOptions.mode,
        cache: finalOptions.cache,
      };

      const response = await fetch(requestUrl, requestInit);

      logHttpResponse(
        response.status,
        response.statusText,
        sysFunctions.getUrlPath(requestUrl),
        method,
      );

      const responseHeaders: Record<string, string> = {};
      response.headers.forEach((value, key) => {
        responseHeaders[key] = value;
      });

      const data: T | null = await this.parseResponseData<T>(response);

      if (!response.ok) {
        throw new HttpError(
          `HTTP Error: ${response.status} ${response.statusText}`,
          response.status,
          response.statusText,
          data,
          responseHeaders,
        );
      }

      const httpResponse: HttpResponse<T> = {
        data,
        status: response.status,
        statusText: response.statusText,
        headers: responseHeaders,
      };

      return this.runResponseInterceptor(httpResponse);
    } catch (error) {
      if (error instanceof Error && error.name === 'AbortError') {
        throw new Error('Request was aborted');
      }

      if (error instanceof HttpError) {
        throw error;
      }

      throw error;
    }
  }

  async get<T>(url: string, options?: HttpClientOptions) {
    return this.request<T>(url, 'GET', options);
  }

  async post<T>(url: string, data?: unknown, options?: HttpClientOptions) {
    return this.request<T>(url, 'POST', { ...options, body: data as BodyInit | null | undefined });
  }

  async put<T>(url: string, data?: unknown, options?: HttpClientOptions) {
    return this.request<T>(url, 'PUT', { ...options, body: data as BodyInit | null | undefined });
  }

  async patch<T>(url: string, data?: unknown, options?: HttpClientOptions) {
    return this.request<T>(url, 'PATCH', { ...options, body: data as BodyInit | null | undefined });
  }

  async delete<T>(url: string, options?: HttpClientOptions) {
    return this.request<T>(url, 'DELETE', options);
  }

  async head<T>(url: string, options?: HttpClientOptions) {
    return this.request<T>(url, 'HEAD', options);
  }

  async options<T>(url: string, options?: HttpClientOptions) {
    return this.request<T>(url, 'OPTIONS', options);
  }

  async connect<T>(url: string, options?: HttpClientOptions) {
    return this.request<T>(url, 'CONNECT', options);
  }

  async trace<T>(url: string, options?: HttpClientOptions) {
    return this.request<T>(url, 'TRACE', options);
  }
}
