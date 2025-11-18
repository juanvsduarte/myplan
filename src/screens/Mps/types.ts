export interface MpsProps {}

export type MpsApiItem = {
  IdMPS: string;
  Item: string;
  Descricao: string;
  Data: string;
  Demanda: number;
  EstoqueInicial: number;
  NecessidadeLiquida: number;
  ProducaoPlanejada: number;
  DataInicioProducao: string;
  EstoqueFinal: number;
  EstoqueMinimo: number;
  EstoqueAlvo: number;
  Forecast: number;
  Faturamento: number;
  Carteira: number;
  capacidade: number;
  recurso: string;
  AccountId: string;
  SiteId: string;
  cenario: string;
};

export type SortDirection = 'ascending' | 'descending';

export type SortConfig = {
  key: keyof MpsApiItem;
  direction: SortDirection;
};

