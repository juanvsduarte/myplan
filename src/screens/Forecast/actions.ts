'use server';

export type ForecastActionState = {
  message: string | null;
  error: Record<string, string[] | undefined> | string | null;
  scenario?: string | null;
};

export type RunForecastPayload = {
  nome_cenario: string;
  horizonte: string;
  granularidade: string;
  agregacao: string;
};

export type SaveForecastEntry = {
  cenario: string;
  data: string;
  sku: string;
  granularidade: string;
  previsao: number;
  siteId: string;
};

const delay = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

const validatePayload = (payload: RunForecastPayload) => {
  const errors: Record<string, string[] | undefined> = {};

  const scenarioName = payload.nome_cenario?.trim();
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
    return {
      error: errors,
      message: null,
      scenario: null,
    };
  }

  await delay(400);

  return {
    message: 'Execução da previsão simulada com sucesso!',
    error: null,
    scenario: scenarioName,
  };
}

export async function saveForecast(
  _payload: SaveForecastEntry[],
): Promise<{ message: string; error: string | null }> {
  await delay(300);
  return {
    message: 'Dados de previsão salvos (mock).',
    error: null,
  };
}

