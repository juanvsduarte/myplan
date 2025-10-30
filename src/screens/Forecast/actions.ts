export type ForecastActionState = {
  message: string | null;
  error: Record<string, string[] | undefined> | string | null;
  scenario?: string | null;
};

export type RunForecastPayload = {
  nome_cenario: string;
  horizonte: string; // número (string) vindo do formulário
  granularidade: 'D' | 'W' | 'M';
  agregacao: 'FAMILIA' | 'TIPOPRODUTO' | 'SKU';
  siteid?: string; // preenchido no submit com o site selecionado
  persistir?: boolean; // default: false (apenas preview)
  preview_rows?: number; // default: 5
};

export type SaveForecastEntry = {
  cenario: string;
  data: string;
  sku: string;
  granularidade: string;
  previsao: number;
  siteId: string;
};

const validatePayload = (payload: RunForecastPayload) => {
  const errors: Record<string, string[] | undefined> = {};

  const scenarioName = (payload.nome_cenario ?? '').trim();
  if (!scenarioName) {
    errors.nome_cenario = ['O nome do cenário é obrigatório.'];
  }

  const horizonNumber = Number(payload.horizonte);
  if (!Number.isFinite(horizonNumber) || horizonNumber < 1) {
    errors.horizonte = ['O horizonte deve ser no mínimo 1.'];
  }

  if (!['D', 'W', 'M'].includes(payload.granularidade)) {
    errors.granularidade = ['Granularidade inválida.'];
  }

  if (!['FAMILIA', 'TIPOPRODUTO', 'SKU'].includes(payload.agregacao)) {
    errors.agregacao = ['Nível de agregação inválido.'];
  }

  return {
    errors,
    scenarioName,
  };
};

export async function runForecast(
  payload: RunForecastPayload,
): Promise<ForecastActionState> {
  const { errors, scenarioName } = validatePayload(payload);

  if (Object.keys(errors).length > 0 || !scenarioName) {
    return { error: errors, message: null, scenario: null };
  }

  try {
    const isLocal = typeof window !== 'undefined' && window.location.origin.includes('localhost');
    const endpoint = isLocal ? 'http://localhost:9001/forecast/run' : '/forecast/run';

    const body = {
      nome_cenario: scenarioName,
      horizonte: Number(payload.horizonte),
      granularidade: payload.granularidade,
      nivel_agregacao: payload.agregacao,
      siteid: payload.siteid ?? '',
      persistir: payload.persistir ?? true,
      preview_rows: payload.preview_rows ?? 5,
    } as const;

    const resp = await fetch(endpoint, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    });

    if (!resp.ok) {
      const text = await resp.text().catch(() => '');
      return {
        error: { geral: [text || `HTTP ${resp.status}`] },
        message: null,
        scenario: null,
      };
    }

    return {
      message: 'Execução de previsão iniciada com sucesso.',
      error: null,
      scenario: scenarioName,
    };
  } catch (e) {
    const message = e instanceof Error ? e.message : 'Falha ao executar previsão.';
    return { error: message, message: null, scenario: null };
  }
}

// Mantém mock para salvar consenso (fora do escopo desta tarefa)
export async function saveForecast(
  _payload: SaveForecastEntry[],
): Promise<{ message: string; error: string | null }> {
  return {
    message: 'Dados de previsão salvos (mock).',
    error: null,
  };
}

