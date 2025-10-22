import type { HttpErrorInspect, HttpErrorJSON } from './types';

export class HttpError extends Error {
  public readonly status: number;
  public readonly statusText: string;
  public readonly data: unknown;
  public readonly headers: Record<string, string>;

  constructor(
    message: string,
    status: number,
    statusText: string,
    data: unknown = null,
    headers: Record<string, string> = {},
  ) {
    super(message);
    this.name = 'HttpError';
    this.status = status;
    this.statusText = statusText;
    this.data = data;
    this.headers = headers;
  }

  toString(): string {
    return `${this.name}: ${this.message}
Status: ${this.status} (${this.statusText})
Data: ${JSON.stringify(this.data, null, 2)}
Headers: ${JSON.stringify(this.headers, null, 2)}`;
  }

  toJSON(): HttpErrorJSON {
    return {
      name: this.name,
      message: this.message,
      status: this.status,
      statusText: this.statusText,
      data: this.data,
      headers: this.headers,
    };
  }

  inspect(): HttpErrorInspect {
    return {
      error: this.message,
      status: this.status,
      statusText: this.statusText,
      data: this.data,
      headers: this.headers,
    };
  }
}
