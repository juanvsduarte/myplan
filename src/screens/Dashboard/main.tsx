import React, { useCallback, useMemo, useState } from 'react';
import { createPortal } from 'react-dom';
import { Filter, Target, TrendingUp, BarChart3, CheckCircle } from 'lucide-react';
import {
  ResponsiveContainer,
  LineChart,
  Line,
  CartesianGrid,
  XAxis,
  YAxis,
  Tooltip,
  Legend,
} from 'recharts';
import type { Props as LegendContentProps } from 'recharts/types/component/DefaultLegendContent';

import './styles.scss';
import type { DashboardProps } from './types';

type ScenarioMetrics = {
  accuracy: number;
  trend: number;
  bias: number;
  confidence: number;
};

type ScenarioPoint = {
  month: string;
  history: number;
  central: number;
  optimistic: number;
  pessimistic: number;
};

type ScenarioInsight = {
  title: string;
  detail: string;
};

type ScenarioSummary = {
  id: string;
  name: string;
  description: string;
  metrics: ScenarioMetrics;
  chart: ScenarioPoint[];
  insights: ScenarioInsight[];
};

type PeriodOption = {
  id: string;
  label: string;
  months: number;
  description: string;
};

const SERIES_CONFIG = [
  { key: 'history', label: 'Histórico', color: '#1f2937' },
  { key: 'central', label: 'Cenário Central', color: '#2563eb' },
  { key: 'optimistic', label: 'Cenário Otimista', color: '#16a34a' },
  { key: 'pessimistic', label: 'Cenário Pessimista', color: '#f97316', strokeDasharray: '6 6' },
] as const;

const PERIOD_OPTIONS: PeriodOption[] = [
  {
    id: '3m',
    label: 'Últimos 3 meses',
    months: 3,
    description: 'Enfoque nos movimentos mais recentes.',
  },
  {
    id: '6m',
    label: 'Últimos 6 meses',
    months: 6,
    description: 'Visão consolidada do semestre.',
  },
];

const SCENARIOS: ScenarioSummary[] = [
  {
    id: 'baseline',
    name: 'Cenário Base',
    description: 'Projeção construída a partir dos modelos mais aderentes aos últimos seis meses.',
    metrics: {
      accuracy: 98.6,
      trend: 4.2,
      bias: 1.8,
      confidence: 93.4,
    },
    chart: [
      { month: '12/23', history: 118000, central: 120500, optimistic: 123800, pessimistic: 115200 },
      { month: '01/24', history: 119400, central: 121600, optimistic: 125100, pessimistic: 116300 },
      { month: '02/24', history: 121200, central: 123800, optimistic: 127400, pessimistic: 118200 },
      { month: '03/24', history: 123000, central: 125900, optimistic: 129600, pessimistic: 120300 },
      { month: '04/24', history: 124800, central: 128200, optimistic: 132100, pessimistic: 122100 },
      { month: '05/24', history: 126400, central: 130400, optimistic: 134500, pessimistic: 123800 },
    ],
    insights: [
      {
        title: 'Sazonalidade controlada',
        detail: 'Os últimos três ciclos mantiveram desvio médio absoluto inferior a 2%, indicando previsões estáveis.',
      },
      {
        title: 'Crescimento orgânico consistente',
        detail: 'A tendência positiva de +4,2% reflete expansão gradual sustentada pelas vendas de itens de giro médio.',
      },
      {
        title: 'Risco operacional baixo',
        detail: 'Variação entre os cenários otimista e pessimista permanece abaixo de 8%, sugerindo baixa volatilidade.',
      },
    ],
  },
  {
    id: 'expansion',
    name: 'Cenário de Expansão',
    description: 'Cenário com aceleração de demanda puxada por lançamentos e abertura de novos canais.',
    metrics: {
      accuracy: 94.3,
      trend: 9.7,
      bias: 3.5,
      confidence: 88.1,
    },
    chart: [
      { month: '12/23', history: 118000, central: 123900, optimistic: 128400, pessimistic: 118600 },
      { month: '01/24', history: 119400, central: 126700, optimistic: 131900, pessimistic: 120200 },
      { month: '02/24', history: 121200, central: 130800, optimistic: 136800, pessimistic: 122900 },
      { month: '03/24', history: 123000, central: 134600, optimistic: 140900, pessimistic: 125800 },
      { month: '04/24', history: 124800, central: 138900, optimistic: 145600, pessimistic: 128100 },
      { month: '05/24', history: 126400, central: 143200, optimistic: 150800, pessimistic: 130600 },
    ],
    insights: [
      {
        title: 'Resposta positiva aos lançamentos',
        detail: 'Segmentos com novos SKUs lideram o crescimento, adicionando 4,8 pontos percentuais ao volume projetado.',
      },
      {
        title: 'Maior sensibilidade a promoções',
        detail: 'Modelo otimista depende de execução promocional superior; monitorar aderência semanal dos canais.',
      },
      {
        title: 'Atenção ao risco de estoque',
        detail: 'Bias de 3,5% indica necessidade de ajustes no mix para evitar acúmulo de produtos de baixa rotação.',
      },
    ],
  },
  {
    id: 'resilience',
    name: 'Cenário de Resiliência',
    description: 'Simulação conservadora voltada a períodos de pressão em custos ou restrição de oferta.',
    metrics: {
      accuracy: 96.8,
      trend: -1.9,
      bias: -2.4,
      confidence: 90.7,
    },
    chart: [
      { month: '12/23', history: 118000, central: 116200, optimistic: 119400, pessimistic: 113000 },
      { month: '01/24', history: 119400, central: 116800, optimistic: 120600, pessimistic: 112700 },
      { month: '02/24', history: 121200, central: 117300, optimistic: 121800, pessimistic: 112400 },
      { month: '03/24', history: 123000, central: 118100, optimistic: 123100, pessimistic: 112000 },
      { month: '04/24', history: 124800, central: 119200, optimistic: 124800, pessimistic: 111600 },
      { month: '05/24', history: 126400, central: 120400, optimistic: 126300, pessimistic: 111200 },
    ],
    insights: [
      {
        title: 'Proteção de margem',
        detail: 'Adjustes na política comercial reduzem bias negativo para -2,4%, preservando rentabilidade.',
      },
      {
        title: 'Capacidade ociosa controlada',
        detail: 'Diferença entre cenário pessimista e histórico aponta espaço para manobras de produção sem perdas.',
      },
      {
        title: 'Monitoramento semanal recomendado',
        detail: 'Indicadores apontam para possível estabilização a partir de maio; acompanhar sell-out com maior frequência.',
      },
    ],
  },
];

const Dashboard: React.FC<DashboardProps> = () => {
  const baselineScenario = SCENARIOS[0];
  const [selectedPeriodId, setSelectedPeriodId] = useState<string>(
    PERIOD_OPTIONS[1]?.id ?? PERIOD_OPTIONS[0]?.id ?? '',
  );
  const [isFilterOpen, setIsFilterOpen] = useState(false);
  const [hiddenLines, setHiddenLines] = useState<Record<string, boolean>>({});

  const selectedScenario = useMemo<ScenarioSummary>(() => baselineScenario, [baselineScenario]);

  const selectedPeriod = useMemo<PeriodOption>(() => {
    return PERIOD_OPTIONS.find((item) => item.id === selectedPeriodId) ?? PERIOD_OPTIONS[0];
  }, [selectedPeriodId]);

  const filteredChart = useMemo<ScenarioPoint[]>(() => {
    const months = selectedPeriod?.months ?? selectedScenario.chart.length;
    if (!Number.isFinite(months) || months >= selectedScenario.chart.length) {
      return selectedScenario.chart;
    }
    return selectedScenario.chart.slice(-months);
  }, [selectedScenario.chart, selectedPeriod]);

  

  const handleToggleLine = useCallback((seriesKey: string) => {
    setHiddenLines((previous) => ({
      ...previous,
      [seriesKey]: !previous[seriesKey],
    }));
  }, []);

  const metricCards = useMemo(() => (
    [
      {
        id: 'accuracy',
        label: 'Acurácia',
        icon: <Target size={18} className="dashboard-analysis__metric-icon" />,
        value: `${selectedScenario.metrics.accuracy.toFixed(1)}%`,
        helper: 'vs. último plano validado',
      },
      {
        id: 'trend',
        label: 'Tendência',
        icon: <TrendingUp size={18} className="dashboard-analysis__metric-icon" />,
        value: `${selectedScenario.metrics.trend >= 0 ? '+' : ''}${selectedScenario.metrics.trend.toFixed(1)}%`,
        helper: 'Crescimento projetado',
      },
      {
        id: 'bias',
        label: 'Bias',
        icon: <BarChart3 size={18} className="dashboard-analysis__metric-icon" />,
        value: `${selectedScenario.metrics.bias.toFixed(1)}%`,
        helper: 'Previsão vs. realizado',
      },
      {
        id: 'confidence',
        label: 'Confiança',
        icon: <CheckCircle size={18} className="dashboard-analysis__metric-icon" />,
        value: `${selectedScenario.metrics.confidence.toFixed(1)}%`,
        helper: 'Nível de confiança do modelo',
      },
    ]
  ), [selectedScenario.metrics]);

  const legendRenderer = useCallback(
    ({ payload }: LegendContentProps) => {
      if (!payload) {
        return null;
      }

      return (
        <ul className="dashboard-analysis__legend">
          {SERIES_CONFIG.map((series) => {
            const legendItem = payload.find((item) => item.dataKey === series.key);
            if (!legendItem) {
              return null;
            }

            const isHidden = Boolean(hiddenLines[series.key]);

            return (
              <li key={series.key}>
                <button
                  type="button"
                  className={`dashboard-analysis__legend-button${isHidden ? ' dashboard-analysis__legend-button--inactive' : ''}`}
                  onClick={() => handleToggleLine(series.key)}
                >
                  <span
                    className="dashboard-analysis__legend-dot"
                    style={{ backgroundColor: series.color }}
                  />
                  <span>{series.label}</span>
                </button>
              </li>
            );
          })}
        </ul>
      );
    },
    [hiddenLines, handleToggleLine],
  );

  const tooltipFormatter = useCallback(
    (value: unknown, name: string | number) => {
      const series = SERIES_CONFIG.find((item) => item.key === name);
      const formattedValue = Number(value ?? 0).toLocaleString('pt-BR');
      return [formattedValue, series?.label ?? String(name)];
    },
    [],
  );

  const yAxisFormatter = useCallback((value: number) => {
    return value.toLocaleString('pt-BR');
  }, []);

  // Removida seleção de cenário

  const handlePeriodSelect = useCallback((periodId: string) => {
    setSelectedPeriodId(periodId);
    setIsFilterOpen(false);
  }, []);

  return (
    <div className="dashboard-analysis">
      <div className="dashboard-analysis__container">
        <header className="dashboard-analysis__header">
          <div className="dashboard-analysis__headline">
            <h1 className="dashboard-analysis__title">Análises de Cenários</h1>
            <p className="dashboard-analysis__subtitle">
              Acompanhe o comportamento dos cenários gerados ao longo do tempo.
            </p>
            <div className="dashboard-analysis__context" style={{ display: 'none' }}>
              {/* cenário removido do contexto */}
              <span className="dashboard-analysis__context-chip">{selectedPeriod.label}</span>
            </div>
          </div>
          <div className="dashboard-analysis__actions">
            <span className="dashboard-analysis__context-chip">{selectedPeriod.label}</span>
            <button
              type="button"
              className="dashboard-analysis__button dashboard-analysis__button--ghost"
              onClick={() => setIsFilterOpen(true)}
              aria-haspopup="dialog"
              aria-expanded={isFilterOpen}
            >
              <Filter size={18} />
              <span>Filtro</span>
            </button>
          </div>
        </header>

        

        <section className="dashboard-analysis__metrics">
          {metricCards.map((metric) => (
            <article key={metric.id} className="dashboard-analysis__metric-card">
              <header className="dashboard-analysis__metric-header">
                <span className="dashboard-analysis__metric-label">{metric.label}</span>
                {metric.icon}
              </header>
              <div className="dashboard-analysis__metric-body">
                <strong className="dashboard-analysis__metric-value">{metric.value}</strong>
                <span className="dashboard-analysis__metric-helper">{metric.helper}</span>
              </div>
            </article>
          ))}
        </section>

        <section className="dashboard-analysis__card">
          <header className="dashboard-analysis__card-header">
            <div>
              <h3 className="dashboard-analysis__card-title">Evolução do Cenário</h3>
              <p className="dashboard-analysis__card-subtitle">
                Compare histórico e projeções geradas pelos modelos treinados ({selectedPeriod.label}).
              </p>
            </div>
          </header>

          <div className="dashboard-analysis__chart">
            <ResponsiveContainer>
              <LineChart data={filteredChart} margin={{ top: 8, right: 8, bottom: 0, left: 8 }}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e5e7eb" />
                <XAxis dataKey="month" tickLine={false} axisLine={false} tickMargin={12} />
                <YAxis tickLine={false} axisLine={false} tickMargin={12} width={80} tickFormatter={yAxisFormatter} />
                <Tooltip
                  formatter={tooltipFormatter}
                  labelFormatter={(label) => `Período: ${label}`}
                  contentStyle={{ borderRadius: 12, border: '1px solid #e5e7eb' }}
                />
                <Legend verticalAlign="bottom" content={legendRenderer} />
                {SERIES_CONFIG.map((series) => (
                  <Line
                    key={series.key}
                    type="monotone"
                    dataKey={series.key}
                    stroke={series.color}
                    strokeWidth={2}
                    dot={{ r: 3 }}
                    hide={Boolean(hiddenLines[series.key])}
                    strokeDasharray={'strokeDasharray' in series ? (series as any).strokeDasharray : undefined}
                    connectNulls
                    name={series.label}
                  />
                ))}
              </LineChart>
            </ResponsiveContainer>
          </div>
        </section>

        <section className="dashboard-analysis__card dashboard-analysis__card--insights">
          <header className="dashboard-analysis__card-header">
            <div>
              <h3 className="dashboard-analysis__card-title">Insights com IA</h3>
              <p className="dashboard-analysis__card-subtitle">Principais aprendizados e recomendações automáticas do cenário.</p>
            </div>
          </header>
          <ul className="dashboard-analysis__insights-list">
            {selectedScenario.insights.map((insight) => (
              <li key={insight.title} className="dashboard-analysis__insight-item">
                <strong>{insight.title}</strong>
                <span>{insight.detail}</span>
              </li>
            ))}
          </ul>
        </section>
      </div>

      {isFilterOpen &&
        createPortal(
          (
            <div
              className="dashboard-analysis__filter-backdrop"
              onClick={() => setIsFilterOpen(false)}
            >
              <aside
                className="dashboard-analysis__filter-drawer"
                role="dialog"
                aria-modal="true"
                aria-label="Selecionar cenário"
                onClick={(event) => event.stopPropagation()}
              >
                <header className="dashboard-analysis__filter-header">
                  <h2>Filtros</h2>
                  <p>Escolha qual cenário deseja analisar.</p>
                </header>
                <div className="dashboard-analysis__filter-body">
                  <section className="dashboard-analysis__filter-section" style={{ display: 'none' }}>
                    <h3>Selecionar cenário</h3>
                    <p>Escolha qual cenário deseja analisar.</p>
                    <div className="dashboard-analysis__filter-periods">
                      {SCENARIOS.map((scenario) => {
                        const isSelected = scenario.id === selectedScenario.id;
                        return (
                          <button
                            key={scenario.id}
                            type="button"
                            className={`dashboard-analysis__filter-option${isSelected ? ' dashboard-analysis__filter-option--active' : ''}`}
                            onClick={() => {}}
                          >
                            <span className="dashboard-analysis__filter-option-title">{scenario.name}</span>
                            <span className="dashboard-analysis__filter-option-description">{scenario.description}</span>
                          </button>
                        );
                      })}
                    </div>
                  </section>

                  <section className="dashboard-analysis__filter-section">
                    <h3>Período analisado</h3>
                    <p>Defina a janela temporal utilizada nos gráficos e métricas.</p>
                    <div className="dashboard-analysis__filter-periods">
                      {PERIOD_OPTIONS.map((option) => {
                        const isActive = option.id === selectedPeriod.id;
                        return (
                          <button
                            key={option.id}
                            type="button"
                            className={`dashboard-analysis__filter-option${isActive ? ' dashboard-analysis__filter-option--active' : ''}`}
                            onClick={() => handlePeriodSelect(option.id)}
                          >
                            <span className="dashboard-analysis__filter-option-title">{option.label}</span>
                            <span className="dashboard-analysis__filter-option-description">{option.description}</span>
                          </button>
                        );
                      })}
                    </div>
                  </section>
                </div>
                <footer className="dashboard-analysis__filter-footer">
                  <button
                    type="button"
                    className="dashboard-analysis__button dashboard-analysis__button--ghost"
                    onClick={() => setIsFilterOpen(false)}
                  >
                    Fechar
                  </button>
                </footer>
              </aside>
            </div>
          ),
          document.body,
        )}
    </div>
  );
};

Dashboard.displayName = 'Dashboard';
export default Dashboard;
