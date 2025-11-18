import type { HttpClientOptions, HttpResponse } from '@/http';

type HttpMethod = 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE' | 'HEAD' | 'OPTIONS' | 'CONNECT' | 'TRACE';

const ok = <T>(data: T, headers: Record<string, string> = {}): HttpResponse<T> => ({
  data,
  status: 200,
  statusText: 'OK',
  headers,
});

const buildURL = (url: string) => {
  try {
    return new URL(url);
  } catch {
    return new URL(url, window.location.origin);
  }
};

const generateGuid = () => crypto?.randomUUID?.() ?? `mock-${Math.random().toString(36).slice(2, 10)}`;

const genRange = (count: number) => Array.from({ length: count }, (_, i) => i);

// Mocks for specific endpoints used in the app
const handleMpsRun = (data?: unknown): HttpResponse<{ runId: string; status: string; received: unknown }> => {
  return ok({ runId: generateGuid(), status: 'started', received: data ?? null });
};
const handleMps = (urlObj: URL): HttpResponse<{ items: any[] }> => {
  const page = Number(urlObj.searchParams.get('page') ?? '1');
  const pageSize = Number(urlObj.searchParams.get('pageSize') ?? '100');
  if (page > 1) return ok({ items: [] });

  const today = new Date();
  const start = new Date(today.getFullYear(), today.getMonth(), 1);
  const days = 20;
  const scenarios = ['Base', 'Simulacao', 'Stress'];
  const itemsList: any[] = [];

  scenarios.forEach((cenario) => {
    ['SKU-001', 'SKU-002', 'SKU-003'].forEach((sku, idx) => {
      genRange(days).forEach((d) => {
        const date = new Date(start);
        date.setDate(start.getDate() + d);
        const demanda = 50 + ((idx + d) % 15);
        const estIni = 500 - d * (idx + 1) * 5;
        const prod = d % 5 === 0 ? 120 : 0;
        let estFinal = estIni - demanda + prod;
        const estoqueMin = 200;
        const estoqueAlvo = 400;
        const capacidade = (idx + 1) * (d % 3 === 0 ? 4.5 : 0);
        const recurso = ['R1', 'R2', 'R3'][idx];
        if (idx === 2 && d % 7 === 1) {
          estFinal = -Math.max(1, Math.abs(estFinal));
        }
        itemsList.push({
          IdMPS: generateGuid(),
          Item: sku,
          Descricao: `Produto ${sku}`,
          Data: date.toISOString(),
          Demanda: demanda,
          EstoqueInicial: estIni,
          NecessidadeLiquida: Math.max(0, demanda - estIni),
          ProducaoPlanejada: prod,
          DataInicioProducao: date.toISOString(),
          EstoqueFinal: estFinal,
          EstoqueMinimo: estoqueMin,
          EstoqueAlvo: estoqueAlvo,
          Forecast: demanda,
          Faturamento: Math.max(0, demanda - 10),
          Carteira: 0,
          capacidade,
          recurso,
          AccountId: 'mock-account',
          SiteId: 'mock-site',
          cenario,
        });
      });
    });
  });

  return ok({ items: itemsList.slice(0, pageSize) });
};

const handleForecastScenarios = (): HttpResponse<{ data: string[] }> => {
  return ok({ data: ['Cenario Base', 'Simulacao Promo', 'Stress Test'] });
};

const handleForecasts = (_urlObj: URL): HttpResponse<{ data: { items: any[] } }> => {
  const start = new Date();
  start.setMonth(start.getMonth() - 6);
  const months = 10;
  const scenarios = ['Cenario Base', 'Simulacao Promo', 'Stress Test'];
  const items: any[] = [];

  scenarios.forEach((cenario) => {
    genRange(months).forEach((i) => {
      const date = new Date(start);
      date.setMonth(start.getMonth() + i);
      const faturamento = Math.max(0, 8000 + i * 500 + (cenario.includes('Promo') ? 3000 : 0) + (Math.sin(i) * 1000));
      const previsao = Math.max(0, 8500 + i * 450 + (cenario.includes('Promo') ? 2800 : 0) + (Math.cos(i) * 1200));
      const modelo = ['central', 'xgboost', 'sarimax'][i % 3];
      items.push({
        cenario,
        data: date.toISOString(),
        previsao: Math.round(previsao),
        faturamento: Math.round(faturamento),
        modelo,
        // uppercase variants used in some code paths
        cenarioUpper: cenario,
        Data: date.toISOString(),
        Previsao: Math.round(previsao),
        Faturamento: Math.round(faturamento),
        Modelo: modelo,
      });
    });
  });

  return ok({ data: { items } });
};

const handleUserPermissions = (): HttpResponse<{ data: { permissions: any[]; sites: any[] } }> => {
  const permissions = [
    { id: 1, name: 'myplan', displayName: 'MyPlan' },
    { id: 2, name: 'dashboard', displayName: 'Dashboard' },
  ];
  const sites = [
    { id: '2BC64B68-634E-42C0-AC2C-30EF7E5F5582', guid: '2BC64B68-634E-42C0-AC2C-30EF7E5F5582', name: 'Site Alpha' },
    { id: '99999999-1111-2222-3333-444444444444', guid: '99999999-1111-2222-3333-444444444444', name: 'Site Beta' },
  ];
  return ok({ data: { permissions, sites } });
};

export const resolveMockResponse = async <T = unknown>(
  method: HttpMethod,
  url: string,
  _data?: unknown,
  _options?: HttpClientOptions,
): Promise<HttpResponse<T>> => {
  void method;
  const u = buildURL(url);
  const pathname = u.pathname;

  // MPS run endpoint
  if (/\/api\/mps\/run$/i.test(pathname)) {
    return handleMpsRun(_data) as unknown as HttpResponse<T>;
  }

  // MPS (absolute Azure URL) and possible relative /api/mps
  if (/\/api\/mps$/i.test(pathname)) {
    return handleMps(u) as unknown as HttpResponse<T>;
  }

  // Forecasts endpoints
  if (/\/api\/forecasts\/cenarios$/i.test(pathname)) {
    return handleForecastScenarios() as unknown as HttpResponse<T>;
  }
  if (/\/api\/forecasts$/i.test(pathname)) {
    return handleForecasts(u) as unknown as HttpResponse<T>;
  }

  // User permissions
  if (/\/api\/user\/permissions$/i.test(pathname)) {
    return handleUserPermissions() as unknown as HttpResponse<T>;
  }

  // Default: OK with null data
  return ok<T>(null as unknown as T);
};
