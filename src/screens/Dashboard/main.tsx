import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { createPortal } from 'react-dom';
import { Filter, Target, TrendingUp, BarChart3, CheckCircle, Calendar } from 'lucide-react';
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
import { useHttpClient } from '@/hooks/HttpClient/useHttpClient';
import { useSitesSelector } from '@/components/Navbar/useSitesSelector';
import { buildMyIndApiUrl } from '@/components/Navbar/useEnvironmentLinks';
import { format } from 'date-fns';

type ScenarioMetrics = {
  accuracyPct: number;
  mapePct: number;
  growthPct: number;
  seasonalIndex: number;
};

type ScenarioPoint = {
  month: string;
  history: number;
  central: number;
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

const SCENARIO_COLORS = ['#2563eb', '#16a34a', '#f97316', '#8b5cf6', '#ef4444', '#059669', '#a855f7', '#f59e0b'];

const PERIOD_OPTIONS: PeriodOption[] = [
  { id: '3m', label: 'Últimos 3 meses', months: 3, description: 'Enfoque nos movimentos mais recentes.' },
  { id: '6m', label: 'Últimos 6 meses', months: 6, description: 'Visão consolidada do semestre.' },
  { id: '12m', label: 'Últimos 12 meses', months: 12, description: 'Visão anual.' },
];

const QUICK_MONTH_OPTIONS: number[] = [1, 3, 6, 12];

const Dashboard: React.FC<DashboardProps> = () => {
  const httpClient = useHttpClient();
  const { selectedSiteId } = useSitesSelector();
  const [scenarioSummaries, setScenarioSummaries] = useState<ScenarioSummary[]>([]);
  const [activeScenarios, setActiveScenarios] = useState<Set<string>>(new Set());
  const [isHistoryVisible, setIsHistoryVisible] = useState(true);
  const [selectedPeriodId] = useState<string>(PERIOD_OPTIONS[1]?.id ?? PERIOD_OPTIONS[0]?.id ?? '');
  const [isFilterOpen, setIsFilterOpen] = useState(false);
  const [customRange, setCustomRange] = useState<{ start: string; end: string }>({ start: '', end: '' });
  const [quickDays, setQuickDays] = useState<number | null>(null);
  const [selectedArea, setSelectedArea] = useState<string>('Todos');
  const [selectedResource, setSelectedResource] = useState<string>('Todos');

  // Estados temporários para os filtros
  const [tempCustomRange, setTempCustomRange] = useState<{ start: string; end: string }>(customRange);
  const [tempQuickDays, setTempQuickDays] = useState<number | null>(quickDays);
  const [tempSelectedArea, setTempSelectedArea] = useState<string>(selectedArea);
  const [tempSelectedResource, setTempSelectedResource] = useState<string>(selectedResource);

  // Atualiza estados temporários quando o drawer é aberto
  useEffect(() => {
    if (isFilterOpen) {
      setTempCustomRange(customRange);
      setTempQuickDays(quickDays);
      setTempSelectedArea(selectedArea);
      setTempSelectedResource(selectedResource);
    }
  }, [isFilterOpen, customRange, quickDays, selectedArea, selectedResource]);

  const averageScenario = useMemo<ScenarioSummary>(() => {
    const empty: ScenarioSummary = {
      id: 'average',
      name: 'Média dos Cenários',
      description: 'Média dos cenários ativos selecionados.',
      metrics: { accuracyPct: 0, mapePct: 0, growthPct: 0, seasonalIndex: 0 },
      chart: [],
      insights: [],
    };

    if (scenarioSummaries.length === 0 || activeScenarios.size === 0) return empty;

    const activeScenariosList = scenarioSummaries.filter(s => activeScenarios.has(s.id));
    if (activeScenariosList.length === 0) return empty;

    // Calcular média das métricas
    const avgMetrics = {
      accuracyPct: activeScenariosList.reduce((sum, s) => sum + s.metrics.accuracyPct, 0) / activeScenariosList.length,
      mapePct: activeScenariosList.reduce((sum, s) => sum + s.metrics.mapePct, 0) / activeScenariosList.length,
      growthPct: activeScenariosList.reduce((sum, s) => sum + s.metrics.growthPct, 0) / activeScenariosList.length,
      seasonalIndex: activeScenariosList.reduce((sum, s) => sum + s.metrics.seasonalIndex, 0) / activeScenariosList.length,
    };

    // Combinar pontos do gráfico
    const allMonths = new Set<string>();
    activeScenariosList.forEach(s => s.chart.forEach(p => allMonths.add(p.month)));

    const avgChart = Array.from(allMonths).sort().map(month => {
      const points = activeScenariosList.map(s => s.chart.find(p => p.month === month));
      const validPoints = points.filter(p => p !== undefined) as ScenarioPoint[];

      return {
        month,
        history: validPoints[0]?.history ?? 0,
        central: validPoints.reduce((sum, p) => sum + p.central, 0) / validPoints.length,
      };
    });

    const insights: ScenarioInsight[] = [
      { title: 'Taxa de Acuracidade', detail: `${avgMetrics.accuracyPct.toFixed(1)}% (média dos cenários ativos).` },
      { title: 'MAPE', detail: `${avgMetrics.mapePct.toFixed(1)}% de erro médio absoluto.` },
      { title: 'Crescimento de Vendas', detail: `${avgMetrics.growthPct >= 0 ? '+' : ''}${avgMetrics.growthPct.toFixed(1)}% vs. início da série.` },
    ];

    return {
      id: 'average',
      name: 'Média dos Cenários',
      description: 'Média calculada a partir dos cenários ativos.',
      metrics: avgMetrics,
      chart: avgChart,
      insights,
    };
  }, [scenarioSummaries, activeScenarios]);

  const selectedPeriod = useMemo<PeriodOption>(() => {
    return PERIOD_OPTIONS.find((item) => item.id === selectedPeriodId) ?? PERIOD_OPTIONS[0];
  }, [selectedPeriodId]);

  const combinedChart = useMemo(() => {
    const months = selectedPeriod?.months ?? 0;
    const useCustom = Boolean(customRange.start && customRange.end);
    const scenarioMonthMap = new Map<string, Map<string, number>>();
    const allMonths = new Set<string>();

    // Vamos popular maps usando o intervalo calculado (startTs..endTs) mais adiante.
    // Por enquanto apenas coletamos todos os meses disponíveis dentro dos charts
    scenarioSummaries.forEach((s) => {
      const m = new Map<string, number>();
      s.chart.forEach((p) => {
        m.set(p.month, p.central);
        allMonths.add(p.month);
      });
      scenarioMonthMap.set(s.id, m);
    });

    const parseMonth = (label: string) => {
      const [mm, yy] = label.split('/');
      const year = Number(`20${String(yy ?? '00').padStart(2, '0')}`);
      const month = Number(mm ?? '1') - 1;
      return new Date(year, month, 1).getTime();
    };

    const parseMonthInput = (yyyyMm: string) => {
      const [y, m] = yyyyMm.split('-');
      const year = Number(y ?? '2000');
      const month = Number(m ?? '01') - 1;
      return new Date(year, month, 1).getTime();
    };

    let sortedMonths = Array.from(allMonths).sort((a, b) => parseMonth(a) - parseMonth(b));

    // Define o ponto central (mês atual)
    const currentDate = new Date();

    if (useCustom) {
        const startTs = parseMonthInput(customRange.start);
        const endTs = parseMonthInput(customRange.end);
        sortedMonths = sortedMonths.filter((label) => {
          const ts = parseMonth(label);
          return ts >= startTs && ts <= endTs;
        });
      } else if (Number.isFinite(months) && months > 0) {
      // Agora interpretamos `months` como meses para trás E meses para frente
      // Ex: months = 6 -> 6 meses históricos antes do mês atual e 6 meses de previsão após
      const monthsBack = months;
      const monthsForward = months;

      const startDate = new Date(currentDate.getFullYear(), currentDate.getMonth() - monthsBack, 1);
      const endDate = new Date(currentDate.getFullYear(), currentDate.getMonth() + monthsForward, 1);
      const startTs = startDate.getTime();
      const endTs = endDate.getTime();

      sortedMonths = sortedMonths.filter((label) => {
        const ts = parseMonth(label);
        return ts >= startTs && ts <= endTs;
      });
      }

    // Build monthly history line from the selected scenario (or the first available)
    const historyMonthMap = new Map<string, number>();
    // Usa o primeiro cenário ativo ou o primeiro cenário disponível para o histórico
    const baseScenario = scenarioSummaries.find((s) => activeScenarios.has(s.id)) ?? scenarioSummaries[0];
    if (baseScenario) {
      // Popula histórico no intervalo configurado
      const startDate = new Date(currentDate.getFullYear(), currentDate.getMonth() - months, 1);
      const startTs = startDate.getTime();
      const startOfCurrentMonthTs = new Date(currentDate.getFullYear(), currentDate.getMonth(), 1).getTime();

      baseScenario.chart.forEach((p) => {
        const ts = parseMonth(p.month);
        if (ts >= startTs && ts <= startOfCurrentMonthTs) {
          historyMonthMap.set(p.month, p.history);
          allMonths.add(p.month);
        }
      });
    }

    // Último mês com histórico disponível
    const historyLabels = Array.from(historyMonthMap.keys()).sort((a, b) => parseMonth(a) - parseMonth(b));
    const lastHistoryLabel = historyLabels.length > 0 ? historyLabels[historyLabels.length - 1] : null;
    const lastHistoryTs = lastHistoryLabel ? parseMonth(lastHistoryLabel) : null;
    const lastHistoryVal = lastHistoryLabel ? historyMonthMap.get(lastHistoryLabel) ?? null : null;

    // Primeiro mês com previsão (central) após o último histórico
    let firstForecastLabel: string | null = null;
    for (const label of Array.from(new Set(sortedMonths))) {
      const ts = parseMonth(label);
      if (lastHistoryTs !== null && ts < lastHistoryTs) continue;
      let hasScenario = false;
      for (const s of scenarioSummaries) {
        const v = scenarioMonthMap.get(s.id)?.get(label);
        if (v !== null && v !== undefined) {
          hasScenario = true;
          break;
        }
      }
      if (hasScenario) {
        firstForecastLabel = label;
        break;
      }
    }

    // Mês de conexão entre histórico e previsão (remove "espaço" entre as séries)
    const connectTs = firstForecastLabel ? parseMonth(firstForecastLabel) : (lastHistoryTs ?? new Date(currentDate.getFullYear(), currentDate.getMonth(), 1).getTime());

    return sortedMonths.map((label) => {
      const row: Record<string, string | number | null> = { month: label };
      const labelTs = parseMonth(label);
      const histVal = historyMonthMap.get(label) ?? null;
      
      // Até o último mês de histórico, usar valores de histórico
      const isHistoricalPoint = lastHistoryTs !== null ? (labelTs <= lastHistoryTs) : false;
      row.history = isHistoricalPoint ? histVal : null;

      // No primeiro mês de previsão, replicar o último valor de histórico para conectar as linhas
      if (
        !isHistoricalPoint &&
        labelTs === connectTs &&
        row.history == null &&
        lastHistoryVal != null &&
        lastHistoryVal !== 0
      ) {
        row.history = lastHistoryVal;
      }

      // Previsões a partir do mês de conexão (inclusive)
      scenarioSummaries.forEach((s) => {
        const scenarioValue = scenarioMonthMap.get(s.id)?.get(label) ?? null;
        row[s.id] = labelTs >= connectTs ? scenarioValue : null;
      });
      
      return row;
    });
  }, [scenarioSummaries, selectedPeriod, customRange, activeScenarios]);

  const legendRenderer = useCallback(
    ({ payload }: LegendContentProps) => {
      if (!payload) return null;
      return (
        <ul className="dashboard-analysis__legend">
          <li>
            <button
              type="button"
              className={`dashboard-analysis__legend-button${isHistoryVisible ? '' : ' dashboard-analysis__legend-button--inactive'}`}
              onClick={() => setIsHistoryVisible(!isHistoryVisible)}
              aria-label="Alternar visualização do histórico"
            >
              <span className="dashboard-analysis__legend-dot" style={{ backgroundColor: '#111827' }} />
              <span>Histórico</span>
            </button>
          </li>
          {scenarioSummaries.map((scn, index) => {
            const isActive = activeScenarios.has(scn.id);
            return (
              <li key={`scenario-${scn.id}`}>
                <button
                  type="button"
                  className={`dashboard-analysis__legend-button${isActive ? '' : ' dashboard-analysis__legend-button--inactive'}`}
                  onClick={() => {
                    const newActive = new Set(activeScenarios);
                    if (isActive) {
                      newActive.delete(scn.id);
                    } else {
                      newActive.add(scn.id);
                    }
                    setActiveScenarios(newActive);
                  }}
                  aria-label={`${isActive ? 'Desativar' : 'Ativar'} cenário ${scn.name}`}
                >
                  <span className="dashboard-analysis__legend-dot" style={{ backgroundColor: SCENARIO_COLORS[index % SCENARIO_COLORS.length] }} />
                  <span>{scn.name}</span>
                </button>
              </li>
            );
          })}
        </ul>
      );
    },
    [scenarioSummaries, activeScenarios, isHistoryVisible],
  );

  const tooltipFormatter = useCallback(
    (value: unknown, name: string | number) => {
      const formattedValue = value == null ? '' : Number(value).toLocaleString('pt-BR');
      if (name === 'history') return [formattedValue, 'Histórico'];
      const scenario = scenarioSummaries.find((s) => s.id === name);
      return [formattedValue, scenario?.name ?? String(name)];
    },
    [scenarioSummaries],
  );

  const yAxisFormatter = useCallback((value: number) => value.toLocaleString('pt-BR'), []);

  
  const formatDateInput = useCallback((d: Date): string => format(d, 'yyyy-MM-dd'), []);

  const applyQuickMonths = useCallback((months: number) => {
    const now = new Date();
    // Define intervalo simétrico: N meses para trás e N meses para frente (inclui mês atual)
    const start = new Date(now.getFullYear(), now.getMonth() - months, 1);
    const end = new Date(now.getFullYear(), now.getMonth() + months, 1);
    setTempCustomRange({ start: formatDateInput(start), end: formatDateInput(end) });
    setTempQuickDays(months);
  }, [formatDateInput]);

  const clearFilters = useCallback(() => {
    setTempCustomRange({ start: '', end: '' });
    setTempQuickDays(null);
    setTempSelectedArea('Todos');
    setTempSelectedResource('Todos');
  }, []);

  const applyFilters = useCallback(() => {
    setCustomRange(tempCustomRange);
    setQuickDays(tempQuickDays);
    setSelectedArea(tempSelectedArea);
    setSelectedResource(tempSelectedResource);
    setIsFilterOpen(false);
  }, [tempCustomRange, tempQuickDays, tempSelectedArea, tempSelectedResource]);

  
  // Efeito para carregar dados e inicializar cenários ativos
  // Efeito para carregar dados e inicializar cenários ativos
  useEffect(() => {
    let ignore = false;
    const load = async () => {
      setActiveScenarios(new Set()); // Limpa cenários ativos ao recarregar
      if (!selectedSiteId) return;
      try {
        const cenResp = await httpClient.get<{ data: string[] }>(
          buildMyIndApiUrl('/api/forecasts/cenarios'),
          { params: { siteId: selectedSiteId } },
        );
        if (ignore) return;
        const scenarioNames = Array.isArray(cenResp.data?.data) ? cenResp.data.data : [];

  const now = new Date();
  const year = now.getFullYear();
  // Expand range to include previous and next year so future months (across year boundary)
  // are returned by the API when user requests forward months.
  const dataIni = `${year - 1}-01-01`;
  const dataFim = `${year + 1}-12-31`;
        const forResp = await httpClient.get<{ data: { items: any[] } }>(
          buildMyIndApiUrl('/api/forecasts'),
          { params: { siteId: selectedSiteId, page: 0, pageSize: 1000, dataIni, dataFim } },
        );
        if (ignore) return;
        const items = Array.isArray(forResp.data?.data?.items) ? forResp.data.data.items : [];

        // removed unused parseBool helper (no longer needed)

        const byScenario = new Map<string, any[]>();
        items.forEach((it) => {
          const sc = String(it.cenario ?? '');
          if (!byScenario.has(sc)) byScenario.set(sc, []);
          byScenario.get(sc)!.push(it);
        });

        const summaries: ScenarioSummary[] = scenarioNames.map((name: string) => {
          const scenItems = byScenario.get(name) ?? [];
          const monthly = new Map<string, { label: string; history: number; models: Record<string, number> }>();
          const add = (dateStr: string, model: string, previsao: number, faturamento: number | null) => {
            const d = new Date(dateStr);
            const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
            const label = format(d, 'MM/yy');
            if (!monthly.has(key)) monthly.set(key, { label, history: 0, models: {} });
            const agg = monthly.get(key)!;
            if (previsao && previsao !== 0) agg.models[model] = (agg.models[model] ?? 0) + previsao;
            if (faturamento !== null && faturamento !== undefined) agg.history += Number(faturamento);
          };
          scenItems.forEach((it) => add(String(it.data ?? it.Data ?? ''), String(it.modelo ?? it.Modelo ?? ''), Number(it.previsao ?? it.Previsao ?? 0), (it.faturamento ?? it.Faturamento ?? null) as number | null));

          const points: ScenarioPoint[] = Array.from(monthly.values())
            .sort((a, b) => a.label.localeCompare(b.label))
            .map((v) => ({ month: v.label, history: Math.round(v.history), central: Math.round(Math.max(0, ...Object.values(v.models))) }));

                    // KPIs
          // 1) MAPE e Acuracidade a partir de pontos mensais (central vs history)
          const apeList = points
            .filter((p) => p.history > 0)
            .map((p) => (Math.abs(p.history - p.central) / p.history) * 100);
          const mapePct = apeList.length > 0 ? apeList.reduce((s, v) => s + v, 0) / apeList.length : 0;
          const accuracyPct = Math.max(0, Math.min(100, 100 - mapePct));

          // 3) Taxa de crescimento de vendas (history: primeiro vs último)
          let growthPct = 0;
          if (points.length > 1) {
            const firstH = points[0].history;
            const lastH = points[points.length - 1].history;
            if (firstH > 0) growthPct = ((lastH - firstH) / firstH) * 100;
          }

          // 4) Índice de sazonalidade (média do mês corrente / média geral)
          let seasonalIndex = 0;
          if (points.length > 0) {
            const overall = points.filter((p) => p.history > 0).map((p) => p.history);
            const overallMean = overall.length > 0 ? overall.reduce((s, v) => s + v, 0) / overall.length : 0;
            const lastLabel = points[points.length - 1].month; // MM/yy
            const mo = Number((lastLabel.split('/')[0] ?? '1'));
            const monthHistory = points
              .filter((p) => Number((p.month.split('/')[0] ?? '1')) === mo && p.history > 0)
              .map((p) => p.history);
            const monthMean = monthHistory.length > 0 ? monthHistory.reduce((s, v) => s + v, 0) / monthHistory.length : 0;
            seasonalIndex = overallMean > 0 ? monthMean / overallMean : 0;
          }

                    const insights: ScenarioInsight[] = [
            { title: 'Taxa de Acuracidade', detail: `${accuracyPct.toFixed(1)}% (base: vendas reais).` },
            { title: 'MAPE', detail: `${mapePct.toFixed(1)}% de erro médio absoluto.` },
            { title: 'Crescimento de Vendas', detail: `${growthPct >= 0 ? '+' : ''}${growthPct.toFixed(1)}% vs. início da série.` },
          ];

          return {
            id: name.toLowerCase().replace(/\s+/g, '-'),
            name,
            description: 'Cenário calculado a partir dos dados da API.',
            metrics: { accuracyPct, mapePct, growthPct, seasonalIndex },
            chart: points,
            insights,
          } as ScenarioSummary;
        });

        setScenarioSummaries(summaries);
        // Inicializa todos os cenários como ativos
        const initialActiveScenarios = new Set(summaries.map(s => s.id));
        setActiveScenarios(initialActiveScenarios);
      } catch {
        setScenarioSummaries([]);
      }
    };
    load();
    return () => { ignore = true; };
  }, [httpClient, selectedSiteId]);

  return (
    <div className="dashboard-analysis">
      <div className="dashboard-analysis__container">
        <header className="dashboard-analysis__header">
          <div className="dashboard-analysis__headline">
            <h1 className="dashboard-analysis__title">Análises de Cenários</h1>
            <p className="dashboard-analysis__subtitle">Acompanhe o comportamento dos cenários gerados ao longo do tempo.</p>
          </div>
          <div className="dashboard-analysis__actions">
            <button
              type="button"
              className="dashboard-analysis__button dashboard-analysis__button--ghost"
              onClick={() => setIsFilterOpen(true)}
              aria-haspopup="dialog"
              aria-expanded={isFilterOpen}
            >
              <Filter size={16} />
              Filtros
            </button>
          </div>
        </header>

        {/* quick filters removed from main container; available inside Filters drawer */}

        <section className="dashboard-analysis__card dashboard-analysis__card--metrics">
          <header className="dashboard-analysis__card-header">
            <div>
              <h3 className="dashboard-analysis__card-title">Métricas do Cenário</h3>
              <p className="dashboard-analysis__card-subtitle">Resumo de desempenho do cenário destacado.</p>
            </div>
          </header>
          <div className="dashboard-analysis__metrics">
            <div
              className="dashboard-analysis__metric-card"
              data-tooltip={'Fórmula: Acurácia = (1 - MAPE) × 100\nMAPE = média(|Real - Prev| / Real) × 100\nInterpretação: Quanto mais próximo de 100%, melhor a aderência do modelo.'}
            >
              <div className="dashboard-analysis__metric-header">
                <span className="dashboard-analysis__metric-label">Taxa de Acuracidade</span>
                <Target size={18} className="dashboard-analysis__metric-icon" />
              </div>
              <div className="dashboard-analysis__metric-body">
                <div className="dashboard-analysis__metric-value">{`${averageScenario.metrics.accuracyPct.toFixed(1)}%`}</div>
                <div className="dashboard-analysis__metric-helper">Percentual de acuracidade média dos cenários ativos</div>
              </div>
            </div>

            <div
              className="dashboard-analysis__metric-card"
              data-tooltip={'Fórmula: MAPE = média(|Real - Prev| / Real) × 100\nInterpretação: Quanto menor o MAPE, melhor a qualidade da previsão; 0% é perfeito.'}
            >
              <div className="dashboard-analysis__metric-header">
                <span className="dashboard-analysis__metric-label">MAPE</span>
                <TrendingUp size={18} className="dashboard-analysis__metric-icon" />
              </div>
              <div className="dashboard-analysis__metric-body">
                <div className="dashboard-analysis__metric-value">{`${averageScenario.metrics.mapePct.toFixed(1)}%`}</div>
                <div className="dashboard-analysis__metric-helper">Erro percentual absoluto médio dos cenários</div>
              </div>
            </div>

            <div
              className="dashboard-analysis__metric-card"
              data-tooltip={'Fórmula: Crescimento = ((Valor_final - Valor_inicial) / Valor_inicial) × 100\nInterpretação: Valor positivo indica crescimento ao longo do período; negativo indica queda.'}
            >
              <div className="dashboard-analysis__metric-header">
                <span className="dashboard-analysis__metric-label">Taxa de Crescimento</span>
                <BarChart3 size={18} className="dashboard-analysis__metric-icon" />
              </div>
              <div className="dashboard-analysis__metric-body">
                <div className="dashboard-analysis__metric-value">{`${averageScenario.metrics.growthPct.toFixed(1)}%`}</div>
                <div className="dashboard-analysis__metric-helper">Variação média vs. início da série</div>
              </div>
            </div>

            <div
              className="dashboard-analysis__metric-card"
              data-tooltip={'Fórmula: Índice de Sazonalidade = (Valor no período / Média da série) × 100\nInterpretação: 100% indica nível médio; >100% acima da média (pico sazonal); <100% abaixo da média (vale sazonal).'}
            >
              <div className="dashboard-analysis__metric-header">
                <span className="dashboard-analysis__metric-label">Índice de Sazonalidade</span>
                <CheckCircle size={18} className="dashboard-analysis__metric-icon" />
              </div>
              <div className="dashboard-analysis__metric-body">
                <div className="dashboard-analysis__metric-value">{`${averageScenario.metrics.seasonalIndex.toFixed(2)}%`}</div>
                <div className="dashboard-analysis__metric-helper">Média do índice de sazonalidade dos cenários</div>
              </div>
            </div>
          </div>
        </section>

        <section className="dashboard-analysis__card dashboard-analysis__card--chart">
          <header className="dashboard-analysis__card-header">
            <div>
              <h3 className="dashboard-analysis__card-title">Evolução dos Cenários</h3>
            </div>
          </header>
          <div className="dashboard-analysis__chart">
            <ResponsiveContainer>
              <LineChart data={combinedChart} margin={{ top: 8, right: 8, bottom: 0, left: 8 }}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e5e7eb" />
                <XAxis dataKey="month" tickLine={false} axisLine={false} tickMargin={12} />
                <YAxis tickLine={false} axisLine={false} tickMargin={12} width={80} tickFormatter={yAxisFormatter} />
                <Tooltip filterNull formatter={tooltipFormatter} contentStyle={{ borderRadius: 12, border: '1px solid #e5e7eb' }} />
                <Legend verticalAlign="bottom" content={legendRenderer} />
                {isHistoryVisible && (
                  <Line
                    key="history"
                    type="monotone"
                    dataKey="history"
                    stroke="#111827"
                    strokeWidth={2}
                    dot={false}
                    name="Histórico"
                  />
                )}
                {scenarioSummaries.map((s, i) => (
                  activeScenarios.has(s.id) && (
                    <Line
                      key={s.id}
                      type="monotone"
                      dataKey={s.id}
                      stroke={SCENARIO_COLORS[i % SCENARIO_COLORS.length]}
                      strokeWidth={2}
                      dot={{ r: 3 }}
                      connectNulls
                      name={s.name}
                    />
                  )
                ))}
              </LineChart>
            </ResponsiveContainer>
          </div>
        </section>

       

        {isFilterOpen &&
          createPortal(
            (
              <div className="dashboard-analysis__filter-backdrop" onClick={() => setIsFilterOpen(false)}>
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
                    <section className="dashboard-analysis__filter-section">
                      <h3>Data flexi­vel</h3>
                      <div className="dashboard-analysis__quick-filters">
                        {QUICK_MONTH_OPTIONS.map((m) => (
                          <button
                            key={`quick-${m}`}
                            type="button"
                            className={`dashboard-analysis__quick-button${tempQuickDays === m ? ' dashboard-analysis__quick-button--active' : ''}`}
                            onClick={() => applyQuickMonths(m)}
                          >
                            {m} {m === 1 ? 'mês' : 'meses'}
                          </button>
                        ))}
                      </div>

                      <div className="dashboard-analysis__date-range">
                        <label>
                          <span style={{ display: 'block', fontSize: '12px', color: '#6b7280', marginBottom: '4px' }}>De</span>
                          <div className="dashboard-analysis__date-input">
                            <input type="date" value={tempCustomRange.start} onChange={(e) => setTempCustomRange((prev) => ({ ...prev, start: e.target.value }))} />
                            <Calendar size={16} />
                          </div>
                        </label>
                        <label>
                          <span style={{ display: 'block', fontSize: '12px', color: '#6b7280', marginBottom: '4px' }}>Até</span>
                          <div className="dashboard-analysis__date-input">
                            <input type="date" value={tempCustomRange.end} onChange={(e) => setTempCustomRange((prev) => ({ ...prev, end: e.target.value }))} />
                            <Calendar size={16} />
                          </div>
                        </label>
                      </div>
                    </section>

                  {false && (
                  <section className="dashboard-analysis__filter-section">
                    <label className="dashboard-analysis__date-field">
                      <span className="dashboard-analysis__date-label">Área</span>
                      <select className="dashboard-analysis__select" value={selectedArea} onChange={(e) => setSelectedArea(e.target.value)}>
                        <option>Todos</option>
                      </select>
                    </label>
                    <label className="dashboard-analysis__date-field">
                      <span className="dashboard-analysis__date-label">Recurso</span>
                      <select className="dashboard-analysis__select" value={selectedResource} onChange={(e) => setSelectedResource(e.target.value)}>
                        <option>Todos</option>
                      </select>
                    </label>
                  </section>
                  )}

                  </div>
                  <footer className="dashboard-analysis__filter-footer">
                    <div style={{ display: 'flex', gap: '12px', width: '100%' }}>
                      <button
                        type="button"
                        className="dashboard-analysis__button dashboard-analysis__button--ghost"
                        style={{ flex: 1 }}
                        onClick={clearFilters}
                      >
                        Limpar
                      </button>
                      <button
                        type="button"
                        className="dashboard-analysis__button dashboard-analysis__button--primary"
                        style={{ flex: 1 }}
                        onClick={applyFilters}
                      >
                        Aplicar
                      </button>
                    </div>
                  </footer>
                </aside>
              </div>
            ),
            document.body,
          )}
      </div>
    </div>
  );
};

Dashboard.displayName = 'Dashboard';
export default Dashboard;




