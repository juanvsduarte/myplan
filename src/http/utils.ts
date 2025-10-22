import sysFunctions from '@/utils/functions';

export const logHttpResponse = (
  status: number,
  statusText: string,
  url: string,
  method: string,
) => {
  sysFunctions.devLog(`🌐 HTTP ${status}: ${statusText} - ${method.toUpperCase()} ${url}`);

  if (status === 401) {
    sysFunctions.devLogWarn(`🔒 Unauthorized - ${method.toUpperCase()} ${url}`);
    return;
  }

  if (status >= 500) {
    sysFunctions.devLogError(
      `🚨 Server Error ${status}: ${statusText} - ${method.toUpperCase()} ${url}`,
    );

    return;
  }

  if (status >= 400 && status < 500) {
    sysFunctions.devLogWarn(
      `⚠️ Client Error ${status}: ${statusText} - ${method.toUpperCase()} ${url}`,
    );
  }
};
