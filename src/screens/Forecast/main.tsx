import React, {
  type FormEvent,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';

import {
  Save,
  Target,
  TrendingUp,
  BarChart3,
  CheckCircle,
  ChevronDown,
  Plus,
  ChevronLeft,
  ChevronRight,
  Loader2,
  Filter,
  Calendar,
} from 'lucide-react';
import { createPortal } from 'react-dom';
import {
  ResponsiveContainer,
  LineChart,
  Line,
  CartesianGrid,
  XAxis,
  YAxis,
  Tooltip,
  Legend,
  Brush,
  ReferenceLine,
} from 'recharts';
 
import type { Props as LegendContentProps } from 'recharts/types/component/DefaultLegendContent';
import { format, parseISO, startOfWeek, parse } from 'date-fns';

import { runForecast, type ForecastActionState, type RunForecastPayload, type SaveForecastEntry } from './actions';
import { useToastification } from '@/components/Toastification/providers/ToastificationProvider';

import type { ForecastProps } from './types';

import './styles.scss';
import { useHttpClient } from '@/hooks/HttpClient/useHttpClient';
import { useSitesSelector } from '@/components/Navbar/useSitesSelector';
import { useLoading } from '@/components/Loading';
import { buildMyIndApiUrl } from '@/components/Navbar/useEnvironmentLinks';

type DataRow = {
  name: string;
  type?: string;
  share: number | null;
  monthlyData: Record<string, number | null>;
  children?: DataRow[];
};

type ForecastApiItem = {
  cenario: string;
  data: string;
  faturamento: number | null;
  previsao: number;
  modelo: string;
  bestmodel: boolean;
  erro_absoluto: number | null;
};

type DisaggregatedForecastItem = {
  IdForecastDesag: string;
  cenario: string;
  data: string;
  familia: string;
  tipo_produto: string;
  sku: string;
  granularidade: string;
  modelo: string;
  previsao: number;
  faturamento: number | null;
  share_tipo_produto: number | null;
  share_sku: number | null;
};

type ChartDataItem = {
  month: string;
  history: number | null;
  [key: string]: number | string | null;
};

const INITIAL_ACTION_STATE: ForecastActionState = {
  message: null,
  error: null,
  scenario: null,
};

const CHART_HISTORY_COLOR = '#1f2937';
const CHART_COLORS = ['#f97316', '#2563eb', '#16a34a', '#8b5cf6', '#facc15'];

type BaseChartTemplateItem = Omit<ForecastApiItem, 'cenario'>;

const BASE_CHART_TEMPLATE: BaseChartTemplateItem[] = [];

const BASE_MONTHS: string[] = [];

type TableStructureSku = {
  code: string;
  share: number;
  forecast: number[];
  actual: number[];
};

type TableStructureType = {
  name: string;
  share: number;
  skus: TableStructureSku[];
};

type TableStructureFamily = {
  name: string;
  types: TableStructureType[];
};

const TABLE_STRUCTURE: TableStructureFamily[] = [];

const generateChartItems = (
  scenarioName: string,
  variation: number,
  jitterSeed: number,
): ForecastApiItem[] =>
  BASE_CHART_TEMPLATE.map((item, index) => {
    const jitter = 1 + Math.sin(index + jitterSeed) * 0.02;
    const previsao = Math.round(item.previsao * variation * jitter);
    const faturamento =
      item.faturamento === null
        ? null
        : Math.round(item.faturamento * (1 + Math.cos(index + jitterSeed) * 0.015));
    const erro =
      item.erro_absoluto === null || faturamento === null
        ? item.erro_absoluto
        : Math.max(0, Math.round(Math.abs(faturamento - previsao) * 0.3));

    return {
      ...item,
      cenario: scenarioName,
      previsao,
      faturamento,
      erro_absoluto: erro,
    };
  });

const generateTableItems = (
  scenarioName: string,
  variation: number,
  seed: string,
): DisaggregatedForecastItem[] => {
  const items: DisaggregatedForecastItem[] = [];

  TABLE_STRUCTURE.forEach((family) => {
    family.types.forEach((type) => {
      type.skus.forEach((sku) => {
        BASE_MONTHS.forEach((month, index) => {
          const drift = 1 + Math.sin(index + variation + seed.length) * 0.015;
          const forecastValue = Math.round(sku.forecast[index] * variation * drift);
          const actualValue = Math.round(
            sku.actual[index] * variation * (1 + Math.cos(index + seed.length) * 0.012),
          );

          items.push({
            IdForecastDesag: `${seed}-${family.name}-${type.name}-${sku.code}-${month}`,
            cenario: scenarioName,
            data: month,
            familia: family.name,
            tipo_produto: type.name,
            sku: sku.code,
            granularidade: 'M',
            modelo: 'Modelo A',
            previsao: forecastValue,
            faturamento: actualValue,
            share_tipo_produto: type.share,
            share_sku: sku.share,
          });
        });
      });
    });
  });

  return items;
};

const formatShare = (share: number | null): string => {
  if (share === null || Number.isNaN(share)) {
    return '--';
  }
  return `${(share * 100).toFixed(1)}%`;
};

const CollapsibleRow: React.FC<{
  item: DataRow;
  level?: number;
  dateHeaders: string[];
  path?: string[];
  onQuantityChange: (path: string[], dateHeader: string, value: number) => void;
}> = ({ item, level = 0, dateHeaders, path = [], onQuantityChange }) => {
  const [isOpen, setIsOpen] = useState(true);
  const currentPath = useMemo(() => [...path, item.name], [path, item.name]);

  const handleToggle = () => {
    setIsOpen((previous) => !previous);
  };

  const renderCellContent = (header: string) => {
    const cellValue = item.monthlyData[header];
    if (cellValue === null || cellValue === undefined) {
      return <span className="forecast__table-empty">-</span>;
    }

    return (
      <input
        type="text"
        className="forecast__table-input"
        inputMode="numeric"
        value={Math.round(cellValue).toLocaleString('pt-BR')}
        onChange={(event) => {
          const rawValue = event.target.value.replace(/\./g, '');
          const parsedValue = Number.parseInt(rawValue, 10);
          if (!Number.isNaN(parsedValue)) {
            onQuantityChange(currentPath, header, parsedValue);
          }
        }}
      />
    );
  };

  return (
    <>
      <tr className="forecast__table-row">
        <td className="forecast__table-cell forecast__table-cell--product">
          <div className="forecast__product" style={{ paddingLeft: `${level * 24}px` }}>
            {item.children && (
              <button
                type="button"
                className={`forecast__toggle ${isOpen ? 'forecast__toggle--open' : ''}`}
                onClick={handleToggle}
              >
                <ChevronDown size={16} strokeWidth={2} />
              </button>
            )}
            <div className="forecast__product-info">
              <span className="forecast__product-name">{item.name}</span>
              {item.type && <span className="forecast__product-kind">{item.type}</span>}
            </div>
          </div>
        </td>
        <td className="forecast__table-cell forecast__table-cell--share">{formatShare(item.share)}</td>
        {dateHeaders.map((header) => (
          <td key={header} className="forecast__table-cell forecast__table-cell--numeric">
            {renderCellContent(header)}
          </td>
        ))}
      </tr>
      {isOpen &&
        item.children?.map((child) => (
          <CollapsibleRow
            key={`${item.name}-${child.name}`}
            item={child}
            level={level + 1}
            dateHeaders={dateHeaders}
            path={currentPath}
            onQuantityChange={onQuantityChange}
          />
        ))}
    </>
  );
};

const Forecast: React.FC<ForecastProps> = () => {
  const { showToast } = useToastification();

  const [scenarios, setScenarios] = useState<string[]>([]);
  const [selectedScenario, setSelectedScenario] = useState<string>('');

  const [granularity, setGranularity] = useState<'D' | 'W' | 'M'>('M');
  const [horizon, setHorizon] = useState<string>('12');
  const [aggregation, setAggregation] = useState<'FAMILIA' | 'TIPOPRODUTO' | 'SKU'>('FAMILIA');
  const [isForecastDialogOpen, setIsForecastDialogOpen] = useState(false);
  const [isFilterOpen, setIsFilterOpen] = useState(false);
  const [customRange, setCustomRange] = useState<{ start: string; end: string }>({ start: '', end: '' });
  const [quickMonths, setQuickMonths] = useState<number | null>(12);
  const [tempCustomRange, setTempCustomRange] = useState<{ start: string; end: string }>(customRange);
  const [tempQuickMonths, setTempQuickMonths] = useState<number | null>(12);

  const [currentPage, setCurrentPage] = useState(0);
  const [tempSelectedScenario, setTempSelectedScenario] = useState<string>('');

  const [apiChartData, setApiChartData] = useState<ForecastApiItem[]>([]);
  const [tableData, setTableData] = useState<DisaggregatedForecastItem[]>([]);
  const [editableTableData, setEditableTableData] = useState<DataRow[]>([]);

  const [actionState, setActionState] = useState<ForecastActionState>(INITIAL_ACTION_STATE);
  const [isGeneratingForecast, setIsGeneratingForecast] = useState(false);
  const [isSavingConsensus, setIsSavingConsensus] = useState(false);
  const [hiddenLines, setHiddenLines] = useState<Record<string, boolean>>({});

  const formRef = useRef<HTMLFormElement>(null);

  const fieldErrors =
    actionState.error && typeof actionState.error === 'object' && !Array.isArray(actionState.error)
      ? actionState.error
      : null;

  const toggleLineVisibility = useCallback((key: string) => {
    setHiddenLines((previous) => ({
      ...previous,
      [key]: !previous[key],
    }));
  }, []);

  useEffect(() => {
    setHiddenLines({});
  }, [selectedScenario]);

  useEffect(() => {
    if (isFilterOpen) {
      setTempCustomRange(customRange);
      setTempQuickMonths(quickMonths);
      setTempSelectedScenario(selectedScenario);
    }
  }, [isFilterOpen, customRange, quickMonths, selectedScenario]);

  const formatDateInput = useCallback((d: Date): string => format(d, 'yyyy-MM-dd'), []);
  const applyQuickMonths = useCallback(
    (months: number) => {
      const now = new Date();
      // Janela simétrica: (hoje - período) até (hoje + período)
      const start = new Date(now.getFullYear(), now.getMonth() - months, 1);
      const end = new Date(now.getFullYear(), now.getMonth() + months + 1, 0);
      setTempCustomRange({ start: formatDateInput(start), end: formatDateInput(end) });
      setTempQuickMonths(months);
    },
    [formatDateInput],
  );

  const applyFilters = useCallback(() => {
    setCustomRange(tempCustomRange);
    setQuickMonths(tempQuickMonths);
    if (tempSelectedScenario) {
      setSelectedScenario(tempSelectedScenario);
    }
    setIsFilterOpen(false);
  }, [tempCustomRange, tempQuickMonths, tempSelectedScenario]);

  useEffect(() => {
    if (!selectedScenario && scenarios.length > 0) {
      setSelectedScenario(scenarios[0]);
    }
  }, [scenarios, selectedScenario]);

  const processed = useMemo(() => {
    if (!selectedScenario) {
      return { headers: [] as string[], rows: [] as DataRow[], granularity: 'M' as const };
    }

    const inRange = (() => {
      const hasCustom = Boolean(customRange.start && customRange.end);
      const months = quickMonths ?? null;
      if (hasCustom) {
        const startTs = new Date(customRange.start).getTime();
        const endTs = new Date(customRange.end).getTime();
        return (dateStr: string) => {
          const ts = new Date(dateStr).getTime();
          return ts >= startTs && ts <= endTs;
        };
      }
      if (Number.isFinite(months) && (months as number) > 0) {
        const now = new Date();
        const start = new Date(now.getFullYear(), now.getMonth() - (months as number), 1).getTime();
        const end = new Date(now.getFullYear(), now.getMonth() + (months as number) + 1, 0).getTime();
        return (dateStr: string) => {
          const ts = new Date(dateStr).getTime();
          return ts >= start && ts <= end;
        };
      }
      return () => true;
    })();

    const filtered = tableData.filter((item) => item.cenario === selectedScenario && inRange(item.data));
    if (filtered.length === 0) {
      return { headers: [] as string[], rows: [] as DataRow[], granularity: 'M' as const };
    }

    const scenarioGranularity = filtered[0].granularidade as 'D' | 'W' | 'M';
    const now = new Date();
    let threshold = new Date(now);
    switch (scenarioGranularity) {
      case 'D':
        threshold = new Date(now.getFullYear(), now.getMonth(), now.getDate());
        break;
      case 'W':
        threshold = startOfWeek(now, { weekStartsOn: 1 });
        break;
      case 'M':
      default:
        threshold = new Date(now.getFullYear(), now.getMonth(), 1);
        break;
    }
    const filteredFuture = filtered.filter((item) => new Date(item.data).getTime() >= threshold.getTime());
    // Se não houver dados futuros, usa o conjunto filtrado completo para não esvaziar a tabela
    const sourceItems = filteredFuture.length > 0 ? filteredFuture : filtered;

    let formatHeader: (date: Date) => string;
    let sortHeaders: (a: string, b: string) => number;

    switch (scenarioGranularity) {
      case 'D':
        formatHeader = (date) => format(date, 'dd/MM');
        sortHeaders = (a, b) => {
          const [dayA, monthA] = a.split('/');
          const [dayB, monthB] = b.split('/');
          return (
            new Date(2000, Number(monthA) - 1, Number(dayA)).getTime() -
            new Date(2000, Number(monthB) - 1, Number(dayB)).getTime()
          );
        };
        break;
      case 'W':
        formatHeader = (date) => format(startOfWeek(date, { weekStartsOn: 1 }), 'dd/MM');
        sortHeaders = (a, b) => {
          const [dayA, monthA] = a.split('/');
          const [dayB, monthB] = b.split('/');
          return (
            new Date(2000, Number(monthA) - 1, Number(dayA)).getTime() -
            new Date(2000, Number(monthB) - 1, Number(dayB)).getTime()
          );
        };
        break;
      case 'M':
      default:
        formatHeader = (date) => format(date, 'MM/yy');
        sortHeaders = (a, b) => {
          const [mA, yA] = a.split('/');
          const [mB, yB] = b.split('/');
          return (
            new Date(Number(`20${yA}`), Number(mA) - 1).getTime() -
            new Date(Number(`20${yB}`), Number(mB) - 1).getTime()
          );
        };
        break;
    }

    let headers: string[] = [];
    if (scenarioGranularity === 'M') {
      const monthsSelected = Number.isFinite(quickMonths) && (quickMonths as number) > 0
        ? (quickMonths as number)
        : null;
      const hasCustom = Boolean(customRange.start && customRange.end);

      if (hasCustom) {
        const startD = new Date(customRange.start);
        const endD = new Date(customRange.end);
        const startMonth = new Date(startD.getFullYear(), startD.getMonth(), 1);
        const endMonth = new Date(endD.getFullYear(), endD.getMonth(), 1);
        const diffMonths =
          (endMonth.getFullYear() - startMonth.getFullYear()) * 12 +
          (endMonth.getMonth() - startMonth.getMonth()) +
          1;
        const count = Math.max(1, diffMonths);
        headers = Array.from({ length: count }, (_, i) =>
          formatHeader(new Date(startMonth.getFullYear(), startMonth.getMonth() + i, 1)),
        );
      } else if (monthsSelected) {
        // Janela simétrica: meses para trás e para frente a partir do mês atual
        const start = new Date(threshold.getFullYear(), threshold.getMonth() - monthsSelected, 1);
        const total = monthsSelected * 2 + 1; // inclui mês atual
        headers = Array.from({ length: total }, (_, i) =>
          formatHeader(new Date(start.getFullYear(), start.getMonth() + i, 1)),
        );
      } else {
        const headersSet = new Set<string>();
        sourceItems.forEach((item) => {
          headersSet.add(formatHeader(parseISO(item.data)));
        });
        headers = Array.from(headersSet).sort(sortHeaders);
      }
    } else {
      const headersSet = new Set<string>();
      sourceItems.forEach((item) => {
        headersSet.add(formatHeader(parseISO(item.data)));
      });
      headers = Array.from(headersSet).sort(sortHeaders);
    }

    const families = new Map<
      string,
      Map<string, Map<string, DisaggregatedForecastItem[]>>
    >();

    sourceItems.forEach((item) => {
      if (!families.has(item.familia)) {
        families.set(item.familia, new Map());
      }
      const familyMap = families.get(item.familia)!;

      if (!familyMap.has(item.tipo_produto)) {
        familyMap.set(item.tipo_produto, new Map());
      }
      const typeMap = familyMap.get(item.tipo_produto)!;

      if (!typeMap.has(item.sku)) {
        typeMap.set(item.sku, []);
      }
      typeMap.get(item.sku)!.push(item);
    });

    const getMonthlyData = (items: DisaggregatedForecastItem[]) => {
      const data: Record<string, number | null> = {};
      headers.forEach((header) => {
        const entry = items.find(
          (item) => formatHeader(parseISO(item.data)) === header,
        );
        data[header] = entry?.previsao ?? null;
      });
      return data;
    };

    const rows: DataRow[] = [];

    families.forEach((familyMap, familyName) => {
      const familyChildren: DataRow[] = [];
      const familyMonthlyData: Record<string, number | null> = {};

      familyMap.forEach((typeMap, typeName) => {
        const typeChildren: DataRow[] = [];
        const typeMonthlyData: Record<string, number | null> = {};
        let typeFirstItem: DisaggregatedForecastItem | undefined;

        typeMap.forEach((skuItems, skuName) => {
          if (!typeFirstItem) {
            typeFirstItem = skuItems[0];
          }
          const skuMonthlyData = getMonthlyData(skuItems);
          typeChildren.push({
            name: skuName,
            type: skuItems[0]?.sku,
            share: skuItems[0]?.share_sku ?? null,
            monthlyData: skuMonthlyData,
          });

          Object.entries(skuMonthlyData).forEach(([key, value]) => {
            if (value !== null) {
              typeMonthlyData[key] = (typeMonthlyData[key] || 0) + value;
            }
          });
        });

        familyChildren.push({
          name: typeName,
          share: typeFirstItem?.share_tipo_produto ?? null,
          monthlyData: typeMonthlyData,
          children: typeChildren,
        });

        Object.entries(typeMonthlyData).forEach(([key, value]) => {
          if (value !== null) {
            familyMonthlyData[key] = (familyMonthlyData[key] || 0) + value;
          }
        });
      });

      rows.push({
        name: familyName,
        share: 1.0,
        monthlyData: familyMonthlyData,
        children: familyChildren,
      });
    });

    return { headers, rows, granularity: scenarioGranularity };
  }, [selectedScenario, tableData, customRange, quickMonths]);

  useEffect(() => {
    setEditableTableData(JSON.parse(JSON.stringify(processed.rows)) as DataRow[]);
  }, [processed.rows]);

  const headersKey = useMemo(() => processed.headers.join('|'), [processed.headers]);

  useEffect(() => {
    setCurrentPage(0);
  }, [headersKey]);

  const dateHeaders = processed.headers;

  const { chartData, models, legendLabels, legendColors } = useMemo(() => {
    if (!selectedScenario) {
      return {
        chartData: [] as ChartDataItem[],
        models: [] as string[],
        accuracy: 0,
        trend: 0,
        bias: 0,
        confidence: 0,
        legendLabels: { history: 'Histórico' } as Record<string, string>,
        legendColors: { history: CHART_HISTORY_COLOR } as Record<string, string>,
      };
    }

    const filtered = apiChartData.filter((item) => item.cenario === selectedScenario);
    if (filtered.length === 0) {
      return {
        chartData: [] as ChartDataItem[],
        models: [] as string[],
        accuracy: 0,
        trend: 0,
        bias: 0,
        confidence: 0,
        legendLabels: { history: 'Histórico' } as Record<string, string>,
        legendColors: { history: CHART_HISTORY_COLOR } as Record<string, string>,
      };
    }

    const uniqueModels = Array.from(new Set(filtered.map((item) => item.modelo)));

    const legendLabelsMap: Record<string, string> = { history: 'Histórico' };
    const legendColorsMap: Record<string, string> = { history: CHART_HISTORY_COLOR };

    uniqueModels.forEach((model, index) => {
      legendLabelsMap[model] = model;
      legendColorsMap[model] = CHART_COLORS[index % CHART_COLORS.length];
    });

    // Ajusta agregação do gráfico conforme granularidade do cenário
    const gran: 'D' | 'W' | 'M' = processed.granularity ?? 'M';
    const nowDate = new Date();
    const startOfCurrentDayTs = new Date(nowDate.getFullYear(), nowDate.getMonth(), nowDate.getDate()).getTime();
    const startOfNextDayTs = new Date(nowDate.getFullYear(), nowDate.getMonth(), nowDate.getDate() + 1).getTime();
    const startOfCurrentWeek = startOfWeek(nowDate, { weekStartsOn: 1 });
    const startOfCurrentWeekTs = startOfCurrentWeek.getTime();
    const startOfNextWeekTs = startOfWeek(new Date(nowDate.getFullYear(), nowDate.getMonth(), nowDate.getDate() + 7), {
      weekStartsOn: 1,
    }).getTime();
    const startOfCurrentMonthTs = new Date(nowDate.getFullYear(), nowDate.getMonth(), 1).getTime();
    const startOfNextMonthTs = new Date(nowDate.getFullYear(), nowDate.getMonth() + 1, 1).getTime();

    type Bucket = { label: string; ts: number; history: number | null; [key: string]: number | string | null };
    const aggregated = filtered.reduce((acc: Record<string, Bucket>, item) => {
      const date = new Date(item.data);
      let key: string;
      let label: string;
      let bucketTs: number;
      switch (gran) {
        case 'D': {
          key = format(date, 'yyyy-MM-dd');
          label = format(date, 'dd/MM');
          bucketTs = new Date(date.getFullYear(), date.getMonth(), date.getDate()).getTime();
          break;
        }
        case 'W': {
          const sow = startOfWeek(date, { weekStartsOn: 1 });
          key = format(sow, 'yyyy-MM-dd');
          label = format(sow, 'dd/MM');
          bucketTs = sow.getTime();
          break;
        }
        case 'M':
        default: {
          key = format(date, 'yyyy-MM');
          label = format(date, 'MM/yy');
          bucketTs = new Date(date.getFullYear(), date.getMonth(), 1).getTime();
        }
      }

      if (!acc[key]) {
        acc[key] = { label, ts: bucketTs, history: null } as Bucket;
        uniqueModels.forEach((model) => {
          acc[key][model] = null;
        });
      }

      const itemTs = date.getTime();
      const isCurrentBucket =
        (gran === 'D' && itemTs >= startOfCurrentDayTs && itemTs < startOfNextDayTs) ||
        (gran === 'W' && itemTs >= startOfCurrentWeekTs && itemTs < startOfNextWeekTs) ||
        (gran === 'M' && itemTs >= startOfCurrentMonthTs && itemTs < startOfNextMonthTs);
      const isPast =
        (gran === 'D' && itemTs < startOfCurrentDayTs) ||
        (gran === 'W' && itemTs < startOfCurrentWeekTs) ||
        (gran === 'M' && itemTs < startOfCurrentMonthTs);

      if (isPast || isCurrentBucket) {
        const histValue = (item.faturamento ?? item.previsao) ?? null;
        if (histValue !== null) {
          const currentHist = (acc[key].history as number | null) ?? 0;
          acc[key].history = currentHist + histValue;
        }
      }
      if (isCurrentBucket || (!isPast && !isCurrentBucket)) {
        if (item.previsao && item.previsao !== 0) {
          const current = (acc[key][item.modelo] as number | null) ?? 0;
          acc[key][item.modelo] = current + item.previsao;
        }
      }

      return acc;
    }, {});

    const formattedRaw = Object.entries(aggregated)
      .sort(([aKey], [bKey]) => aKey.localeCompare(bKey))
      .map(([, value]) => {
        const item: ChartDataItem = {
          month: value.label as string,
          history: (value.history as number | null) ?? null,
          ts: value.ts as number,
        };
        uniqueModels.forEach((model) => {
          item[model] = (value[model] as number) ?? null;
        });
        return item;
      });

    const now = new Date();
    const hasCustom = Boolean(customRange.start && customRange.end);
    const months = quickMonths ?? null;
    let chartData = formattedRaw;
    if (hasCustom) {
      const startTs = new Date(customRange.start).getTime();
      const endTs = new Date(customRange.end).getTime();
      chartData = formattedRaw.filter((row) => {
        const ts = (row as any).ts as number | undefined;
        return typeof ts === 'number' ? ts >= startTs && ts <= endTs : true;
      });
    } else if (Number.isFinite(months) && (months as number) > 0) {
      // Janela simétrica pelo tempo: [hoje - m meses .. hoje + m meses]
      const start = new Date(now.getFullYear(), now.getMonth() - (months as number), 1).getTime();
      const end = new Date(now.getFullYear(), now.getMonth() + (months as number) + 1, 0).getTime();
      chartData = formattedRaw.filter((row) => {
        const ts = (row as any).ts as number | undefined;
        return typeof ts === 'number' ? ts >= start && ts <= end : true;
      });
    }

    return {
      chartData,
      models: uniqueModels,
      legendLabels: legendLabelsMap,
      legendColors: legendColorsMap,
    };
  }, [apiChartData, selectedScenario, customRange, quickMonths, processed.granularity]);

  // Métricas no padrão do Dashboard, aplicadas ao cenário selecionado
  const scenarioDashboardMetrics = useMemo(() => {
    if (!selectedScenario) {
      return { accuracyPct: 0, mapePct: 0, growthPct: 0, seasonalIndex: 0 };
    }

    const filtered = apiChartData.filter((item) => item.cenario === selectedScenario);
    if (filtered.length === 0) {
      return { accuracyPct: 0, mapePct: 0, growthPct: 0, seasonalIndex: 0 };
    }

    type MonthlyAgg = { label: string; history: number; models: Record<string, number> };
    const monthly = new Map<string, MonthlyAgg>();
    const add = (dateStr: string, model: string, previsao: number, faturamento: number | null) => {
      const d = new Date(dateStr);
      const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
      const label = format(d, 'MM/yy');
      if (!monthly.has(key)) monthly.set(key, { label, history: 0, models: {} });
      const agg = monthly.get(key)!;
      if (previsao && previsao !== 0) agg.models[model] = (agg.models[model] ?? 0) + previsao;
      if (faturamento !== null && faturamento !== undefined) agg.history += Number(faturamento);
    };

    filtered.forEach((it) => add(String(it.data ?? ''), String(it.modelo ?? ''), Number(it.previsao ?? 0), (it.faturamento ?? null) as number | null));

    const points = Array.from(monthly.values())
      .sort((a, b) => a.label.localeCompare(b.label))
      .map((v) => ({
        label: v.label,
        history: Math.round(v.history),
        central: Math.round(Math.max(0, ...Object.values(v.models))) || 0,
      }));

    // MAPE e Acurácia
    const apeList = points.filter((p) => p.history > 0).map((p) => (Math.abs(p.history - p.central) / p.history) * 100);
    const mapePct = apeList.length > 0 ? apeList.reduce((s, v) => s + v, 0) / apeList.length : 0;
    const accuracyPct = Math.max(0, Math.min(100, 100 - mapePct));

    // Crescimento (history: primeiro vs último)
    let growthPct = 0;
    if (points.length > 1) {
      const firstH = points[0].history;
      const lastH = points[points.length - 1].history;
      if (firstH > 0) growthPct = ((lastH - firstH) / firstH) * 100;
    }

    // Índice de sazonalidade (média do mês corrente / média geral)
    let seasonalIndex = 0;
    if (points.length > 0) {
      const overall = points.filter((p) => p.history > 0).map((p) => p.history);
      const overallMean = overall.length > 0 ? overall.reduce((s, v) => s + v, 0) / overall.length : 0;
      const lastLabel = points[points.length - 1].label; // MM/yy
      const mo = Number((lastLabel.split('/')[0] ?? '1'));
      const monthHistory = points.filter((p) => Number((p.label.split('/')[0] ?? '1')) === mo && p.history > 0).map((p) => p.history);
      const monthMean = monthHistory.length > 0 ? monthHistory.reduce((s, v) => s + v, 0) / monthHistory.length : 0;
      seasonalIndex = overallMean > 0 ? monthMean / overallMean : 0;
    }

    return { accuracyPct, mapePct, growthPct, seasonalIndex };
  }, [apiChartData, selectedScenario]);

  const { todayLabel, brushStartIndex, brushEndIndex } = useMemo(() => {
    const now = new Date();
    const gran: 'D' | 'W' | 'M' = processed.granularity ?? 'M';
    const todayLabel =
      gran === 'D'
        ? format(now, 'dd/MM')
        : gran === 'W'
          ? format(startOfWeek(now, { weekStartsOn: 1 }), 'dd/MM')
          : format(now, 'MM/yy');
    const windowMonths = Number.isFinite(quickMonths) && (quickMonths as number) > 0 ? (quickMonths as number) : 12;
    const total = chartData.length;
    let centerIndex = chartData.findIndex((r: any) => r.month === todayLabel);
    if (centerIndex === -1 && total > 0) {
      const targetTs =
        gran === 'D'
          ? new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime()
          : gran === 'W'
            ? startOfWeek(now, { weekStartsOn: 1 }).getTime()
            : new Date(now.getFullYear(), now.getMonth(), 1).getTime();
      let bestIdx = 0;
      let bestDelta = Number.POSITIVE_INFINITY;
      for (let i = 0; i < total; i++) {
        const ts = (chartData[i] as any).ts as number | undefined;
        if (typeof ts !== 'number') continue;
        const delta = Math.abs(ts - targetTs);
        if (delta < bestDelta) {
          bestDelta = delta;
          bestIdx = i;
        }
      }
      centerIndex = bestIdx;
    }
    const brushStartIndex = Math.max(0, centerIndex - windowMonths);
    const brushEndIndex = Math.min(total > 0 ? total - 1 : 0, centerIndex + windowMonths);
    return { todayLabel, brushStartIndex, brushEndIndex };
  }, [chartData, quickMonths, processed.granularity]);

  // ---------------------------
  // Integração com API real
  // ---------------------------
  // Estas APIs (/api/forecasts e /api/forecasts/cenarios) são destinadas à página de Dashboard.
  // Para a página de Forecast usaremos outras APIs (a definir). Mantemos desabilitado por padrão.
  const USE_DASHBOARD_APIS_FOR_FORECAST = true;
  const httpClient = useHttpClient();
  const { selectedSiteId } = useSitesSelector();
  const { startLoading, stopLoading } = useLoading();

  // Helper: interpreta valores booleanos que podem vir como string/number
  const parseBool = (value: unknown): boolean => {
    if (typeof value === 'boolean') return value;
    if (typeof value === 'string') return value.toLowerCase() === 'true';
    if (typeof value === 'number') return value !== 0;
    return false;
  };

  // Carrega cenários do site
  useEffect(() => {
    let ignore = false;
    const loadScenarios = async () => {
      if (!selectedSiteId) return;
      try {
        // Alinha com o endpoint já utilizado no Dashboard
        const endpoint = buildMyIndApiUrl('/api/forecasts-desaggregated/cenarios');

        const params: Record<string, string | number> = { siteId: selectedSiteId };
        const hasCustom = Boolean(customRange.start && customRange.end);
        const months = quickMonths ?? null;
        if (hasCustom) {
          params.dataIni = customRange.start;
          params.dataFim = customRange.end;
        } else if (Number.isFinite(months) && (months as number) > 0) {
          const now = new Date();
          const start = new Date(now.getFullYear(), now.getMonth(), 1);
          const end = new Date(now.getFullYear(), now.getMonth() + (months as number) + 1, 0);
          params.dataIni = formatDateInput(start);
          params.dataFim = formatDateInput(end);
        } else {
          // Padrão: solicitar do início do mês atual até 12 meses à frente
          const now = new Date();
          const start = new Date(now.getFullYear(), now.getMonth(), 1);
          const end = new Date(now.getFullYear(), now.getMonth() + 12 + 1, 0);
          params.dataIni = formatDateInput(start);
          params.dataFim = formatDateInput(end);
        }

        const resp = await httpClient.get<any>(endpoint, { params });
        if (ignore) return;
        const list = Array.isArray(resp.data?.data)
          ? resp.data.data
          : Array.isArray(resp.data?.data?.items)
            ? resp.data.data.items
            : [];
        setScenarios(list);
        if (!selectedScenario && list.length > 0) {
          setSelectedScenario(list[0]);
          setTempSelectedScenario(list[0]);
        }
      } catch {
        // mantém vazio em caso de erro
      }
    };
    loadScenarios();
    return () => {
      ignore = true;
    };
  }, [httpClient, selectedScenario, selectedSiteId, customRange, quickMonths]);

  // Carrega forecasts do site (agregados por cenário/modelo)
  useEffect(() => {
    if (!USE_DASHBOARD_APIS_FOR_FORECAST) return;
    let ignore = false;
    const loadForecasts = async () => {
      if (!selectedSiteId) return;
      try {
        const params: Record<string, string | number> = { siteId: selectedSiteId };
        const hasCustom = Boolean(customRange.start && customRange.end);
        const months = quickMonths ?? null;
        if (hasCustom) {
          params.dataIni = customRange.start;
          params.dataFim = customRange.end;
        } else if (Number.isFinite(months) && (months as number) > 0) {
          const now = new Date();
          const start = new Date(now.getFullYear(), now.getMonth() - (months as number), 1);
          const end = new Date(now.getFullYear(), now.getMonth() + (months as number) + 1, 0);
          params.dataIni = format(start, 'yyyy-MM-dd');
          params.dataFim = format(end, 'yyyy-MM-dd');
        } else {
          const now = new Date();
          const start = new Date(now.getFullYear(), now.getMonth() - 12, 1);
          const end = new Date(now.getFullYear(), now.getMonth() + 12 + 1, 0);
          params.dataIni = format(start, 'yyyy-MM-dd');
          params.dataFim = format(end, 'yyyy-MM-dd');
        }

        const resp = await httpClient.get<{
          data: { page: number; pageSize: number; total: number; items: any[] };
        }>(
          buildMyIndApiUrl('/api/forecasts'),
          { params: { ...params, page: 1, pageSize: 1000 } },
        );
        if (ignore) return;
        const items = Array.isArray(resp.data?.data?.items) ? resp.data.data.items : [];

        const chartItems = items.map((it: any) => ({
          cenario: it.cenario ?? '',
          data: it.data ?? it.Data ?? '',
          faturamento: it.faturamento ?? it.Faturamento ?? null,
          previsao: Number(it.previsao ?? it.Previsao ?? 0),
          modelo: String(it.modelo ?? it.Modelo ?? ''),
          bestmodel: parseBool(it.bestmodel ?? it.BestModel ?? it.bestModel),
          erro_absoluto: (it.erro_absoluto ?? it.erroAbsoluto ?? it.ErroAbsoluto ?? null) as number | null,
        })) as ForecastApiItem[];
        setApiChartData(chartItems);

        // tabela vem do endpoint desagregado; não popular aqui
      } catch {
        // mantém vazio em caso de erro
      }
    };
    loadForecasts();
    return () => {
      ignore = true;
    };
  }, [httpClient, selectedSiteId, customRange, quickMonths]);

  // Carrega forecasts desagregados (API fornecida) e popula cenários, gráfico e tabela
  useEffect(() => {
    let ignore = false;
    const loadDesaggregated = async () => {
      if (!selectedSiteId || !selectedScenario) return;

      try {
        startLoading();
        // Em localhost, a API fornecida usa https://localhost:51685
        // Em outros ambientes, usamos a base já configurada do MyInd API
        const isLocal = window.location.origin.includes('localhost');
        const endpoint = isLocal
          ? 'https://localhost:51685/api/forecasts-desaggregated'
          : buildMyIndApiUrl('/api/forecasts-desaggregated');

        type DesaggregatedItemApi = {
          idForecastDesag?: number | string;
          cenario?: string;
          data?: string;
          familia?: string;
          tipoProduto?: string;
          sku?: string;
          granularidade?: string;
          modelo?: string;
          previsao?: number;
          faturamento?: number | null;
          erroAbsoluto?: number | null;
          shareTipoProduto?: number | null;
          shareSku?: number | null;
        };

        type DesaggregatedResponse = {
          data?: {
            page?: number;
            pageSize?: number;
            total?: number;
            items?: DesaggregatedItemApi[];
          };
        };

        const params: Record<string, string | number> = { siteId: selectedSiteId, cenario: selectedScenario };
        const hasCustom = Boolean(customRange.start && customRange.end);
        const months = quickMonths ?? null;
        if (hasCustom) {
          params.dataIni = customRange.start;
          params.dataFim = customRange.end;
        } else if (Number.isFinite(months) && (months as number) > 0) {
          const now = new Date();
          const start = new Date(now.getFullYear(), now.getMonth() - (months as number), 1);
          const end = new Date(now.getFullYear(), now.getMonth() + (months as number) + 1, 0);
          params.dataIni = formatDateInput(start);
          params.dataFim = formatDateInput(end);
        } else {
          const now = new Date();
          const start = new Date(now.getFullYear(), now.getMonth() - 12, 1);
          const end = new Date(now.getFullYear(), now.getMonth() + 12 + 1, 0);
          params.dataIni = formatDateInput(start);
          params.dataFim = formatDateInput(end);
        }

        const PAGE_SIZE = 1000;
        let page = 0;
        let total: number | null = null;
        const allItems: DesaggregatedItemApi[] = [];
        while (true) {
          const resp = await httpClient.get<DesaggregatedResponse>(endpoint, {
            params: { ...params, page, pageSize: PAGE_SIZE },
          });
          if (ignore) return;

          const dataPage = resp.data?.data;
          const pageItems: DesaggregatedItemApi[] = Array.isArray(dataPage?.items)
            ? (dataPage!.items as DesaggregatedItemApi[])
            : [];

          if (typeof dataPage?.total === 'number' && Number.isFinite(dataPage.total)) {
            total = dataPage.total as number;
          }

          allItems.push(...pageItems);

          const gotAllByTotal = total !== null && allItems.length >= (total as number);
          const lastPageBySize = pageItems.length < PAGE_SIZE;
          if (gotAllByTotal || lastPageBySize) break;

          page += 1;
        }

        const items = allItems;

        // Mantém o cenário escolhido pelo usuário; não realinha automaticamente

        // Gráfico/métricas não são populados aqui; vêm do endpoint agregado (/api/forecasts)

        const tableItems = items.map((it) => ({
          IdForecastDesag: String(it.idForecastDesag ?? ''),
          cenario: (it.cenario ?? selectedScenario) as string,
          data: it.data ?? '',
          familia: String(it.familia ?? ''),
          tipo_produto: String(it.tipoProduto ?? ''),
          sku: String(it.sku ?? ''),
          granularidade: String(it.granularidade ?? 'M'),
          modelo: String(it.modelo ?? ''),
          previsao: Number(it.previsao ?? 0),
          faturamento: (it.faturamento ?? null) as number | null,
          share_tipo_produto: (it.shareTipoProduto ?? null) as number | null,
          share_sku: (it.shareSku ?? null) as number | null,
        })) as DisaggregatedForecastItem[];
        const tableItemsFiltered = tableItems.filter((it) => it.cenario === selectedScenario);
        setTableData(tableItemsFiltered.length > 0 ? tableItemsFiltered : tableItems);
      } catch {
        // Mantém vazio em caso de erro
      } finally {
        stopLoading();
      }
    };

    loadDesaggregated();
    return () => {
      ignore = true;
    };
  }, [selectedScenario, selectedSiteId, customRange, quickMonths]);

  const handleQuantityChange = useCallback(
    (path: string[], dateHeader: string, newValue: number) => {
      setEditableTableData((currentData) => {
        const newData = JSON.parse(JSON.stringify(currentData)) as DataRow[];

        let currentLevel = newData;
        const parentStack: { level: DataRow[]; index: number }[] = [];

        path.forEach((segment, index) => {
          const nodeIndex = currentLevel.findIndex((node) => node.name === segment);
          if (nodeIndex === -1) {
            return;
          }

          if (index < path.length - 1) {
            parentStack.push({ level: currentLevel, index: nodeIndex });
            currentLevel = currentLevel[nodeIndex].children ?? [];
          } else {
            const node = currentLevel[nodeIndex];
            const oldValue = node.monthlyData[dateHeader] ?? 0;
            const delta = newValue - oldValue;

            node.monthlyData[dateHeader] = newValue;

            const distribute = (target: DataRow, value: number) => {
              if (!target.children) {
                return;
              }

              const totalShare = target.children.reduce(
                (sum, child) => sum + (child.share ?? 0),
                0,
              );

              target.children.forEach((child) => {
                const share = child.share ?? 0;
                const childValue =
                  totalShare > 0
                    ? (value * share) / totalShare
                    : value / (target.children?.length ?? 1);
                child.monthlyData[dateHeader] = childValue;
                distribute(child, childValue);
              });
            };

            distribute(node, newValue);

            parentStack.reverse().forEach(({ level, index: parentIndex }) => {
              const parentNode = level[parentIndex];
              const currentTotal =
                parentNode.monthlyData[dateHeader] !== undefined
                  ? parentNode.monthlyData[dateHeader]!
                  : 0;
              parentNode.monthlyData[dateHeader] = currentTotal + delta;
            });
          }
        });

        const recalculate = (data: DataRow[]) => {
          data.forEach((family) => {
            if (family.children) {
              let familyTotal = 0;
              family.children.forEach((type) => {
                if (type.children) {
                  let typeTotal = 0;
                  type.children.forEach((sku) => {
                    typeTotal += sku.monthlyData[dateHeader] ?? 0;
                  });
                  type.monthlyData[dateHeader] = typeTotal;
                  familyTotal += typeTotal;
                } else {
                  familyTotal += type.monthlyData[dateHeader] ?? 0;
                }
              });
              family.monthlyData[dateHeader] = familyTotal;
            }
          });
        };

        recalculate(newData);
        return newData;
      });
    },
    [],
  );

  const itemsPerPage = 6;
  const totalPages = Math.max(1, Math.ceil(dateHeaders.length / itemsPerPage));
  const paginatedDateHeaders =
    totalPages > 1
      ? dateHeaders.slice(currentPage * itemsPerPage, (currentPage + 1) * itemsPerPage)
      : dateHeaders;

  useEffect(() => {
    if (currentPage >= totalPages) {
      setCurrentPage(totalPages - 1);
    }
  }, [currentPage, totalPages]);

  const handleSave = useCallback(async () => {
    if (!selectedScenario) {
      showToast({
        variant: 'warning',
        title: 'Selecione um cenário',
        description: 'É necessário escolher um cenário para salvar os dados.',
      });
      return;
    }

    const payload: SaveForecastEntry[] = [];
    const scenarioGranularity =
      processed.granularity ??
      (tableData.find((item) => item.cenario === selectedScenario)?.granularidade ?? 'M');

    const granularityMap: Record<string, string> = { D: 'diario', W: 'semanal', M: 'mensal' };
    const currentYear = new Date().getFullYear();

    const extractSkus = (nodes: DataRow[]) => {
      nodes.forEach((node) => {
        if (node.children) {
          extractSkus(node.children);
        }

        if (!node.children && node.type) {
          Object.entries(node.monthlyData).forEach(([header, previsao]) => {
            if (previsao !== null) {
              let parsedDate: Date;
              if (scenarioGranularity === 'D' || scenarioGranularity === 'W') {
                parsedDate = parse(header, 'dd/MM', new Date(currentYear, 0, 1));
              } else {
                parsedDate = parse(header, 'MM/yy', new Date());
              }

              payload.push({
                cenario: selectedScenario,
                data: format(parsedDate, 'yyyy-MM-dd'),
                sku: node.type ?? node.name,
                granularidade: granularityMap[scenarioGranularity] ?? 'mensal',
                previsao,
                siteId: selectedSiteId ?? '',
              });
            }
          });
        }
      });
    };

    extractSkus(editableTableData);

    if (payload.length === 0) {
      showToast({
        variant: 'info',
        title: 'Sem dados para salvar',
        description: 'Não há alterações para enviar.',
      });
      return;
    }

    setIsSavingConsensus(true);
    try {
      const endpoint = 'https://localhost:51685/api/forecast-consensus';
      await httpClient.post(endpoint, payload);
      showToast({
        variant: 'success',
        title: 'Sucesso',
        description: 'Dados de previsão salvos com sucesso.',
      });
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Falha ao salvar previsão.';
      showToast({
        variant: 'error',
        title: 'Erro ao salvar',
        description: message,
      });
    } finally {
      setIsSavingConsensus(false);
    }
  }, [editableTableData, processed.granularity, selectedScenario, selectedSiteId, showToast, tableData, httpClient]);

  const handleForecastSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    const formData = new FormData(event.currentTarget);

    const payload: RunForecastPayload = {
      nome_cenario: String(formData.get('nome-cenario') ?? ''),
      horizonte: String(formData.get('horizonte') ?? ''),
      granularidade: String(formData.get('granularidade') ?? 'M') as RunForecastPayload['granularidade'],
      agregacao: String(formData.get('agregacao') ?? 'FAMILIA') as RunForecastPayload['agregacao'],
      siteid: selectedSiteId ?? '',
      persistir: true,
      preview_rows: 5,
    };

    setIsGeneratingForecast(true);
    const result = await runForecast(payload);
    setActionState((previous) => ({
      ...result,
      scenario: result.scenario ?? previous.scenario,
    }));

    if (result.message) {
      showToast({
        variant: 'success',
        title: 'Sucesso',
        description: result.message,
      });
      setIsForecastDialogOpen(false);
      setActionState(INITIAL_ACTION_STATE);

      if (result.scenario) {
        const scenarioName = result.scenario;
        const isNewScenario = !scenarios.includes(scenarioName);

        if (isNewScenario) {
          const variation = 0.9 + Math.random() * 0.2;
          const jitterSeed = scenarios.length + Math.random();
          const newChartItems = generateChartItems(scenarioName, variation, jitterSeed);
          const newTableItems = generateTableItems(
            scenarioName,
            variation,
            `generated-${Date.now()}`,
          );

          setApiChartData((previous) => previous.concat(newChartItems));
          setTableData((previous) => previous.concat(newTableItems));
          setScenarios((previous) => [...previous, scenarioName]);
        }

        setSelectedScenario(scenarioName);
      }
    } else if (typeof result.error === 'string') {
      showToast({
        variant: 'error',
        title: 'Erro na execução',
        description: result.error,
      });
    }

    setIsGeneratingForecast(false);
  };

  const renderLegend = useCallback(
    (props: LegendContentProps) => {
      if (!props.payload) {
        return null;
      }

      return (
        <ul className="forecast__legend">
          {props.payload.map((item) => {
            if (!item || typeof item.value !== 'string') {
              return null;
            }

            const dataKey = item.dataKey as string;
            const label = legendLabels[dataKey] ?? item.value;
            const isHidden = hiddenLines[dataKey];

            return (
              <li key={dataKey}>
                <button
                  type="button"
                  className={`forecast__legend-item ${isHidden ? 'forecast__legend-item--hidden' : ''}`}
                  onClick={() => toggleLineVisibility(dataKey)}
                >
                  <span
                    className="forecast__legend-color"
                    style={{
                      backgroundColor: isHidden ? '#d1d5db' : legendColors[dataKey] ?? item.color,
                    }}
                  />
                  <span>{label}</span>
                </button>
              </li>
            );
          })}
        </ul>
      );
    },
    [hiddenLines, legendColors, legendLabels, toggleLineVisibility],
  );

  return (
    <div className="forecast">
      <div className="forecast__container">
        <header className="forecast__header">
          <div className="forecast__headline" />

          <div className="forecast__actions">
            <label className="forecast__selector">
              <span className="forecast__selector-label">Cenário</span>
              <select
                className="forecast__select"
                value={tempSelectedScenario || selectedScenario}
                onChange={(event) => {
                  const value = event.target.value;
                  setTempSelectedScenario(value);
                  setSelectedScenario(value);
                }}
                disabled={scenarios.length === 0}
              >
                {scenarios.map((scenario) => (
                  <option key={scenario} value={scenario}>
                    {scenario}
                  </option>
                ))}
              </select>
            </label>

            <button
              type="button"
              className="forecast__button forecast__button--primary"
              onClick={() => {
                setActionState(INITIAL_ACTION_STATE);
                setIsForecastDialogOpen(true);
              }}
            >
              <Plus size={18} />
              <span>Executar Previsão</span>
            </button>
          </div>
        </header>

        <div className="forecast__current-scenario" aria-live="polite">
          <span className="forecast__selector-label">Cenário selecionado</span>
          <strong>{selectedScenario || '-'}</strong>
        </div>

        <section className="dashboard-analysis__card dashboard-analysis__card--metrics">
          <header className="dashboard-analysis__card-header">
            <div>
              <h3 className="dashboard-analysis__card-title">Métricas do Cenário</h3>
              <p className="dashboard-analysis__card-subtitle">Resumo de desempenho do cenário selecionado.</p>
            </div>
          </header>
          <div className="forecast__metric-grid">
          <article
            className="forecast__metric-card"
            data-tooltip={'Fórmula: Acurácia = (1 - MAPE) × 100\nMAPE = média(|Real - Prev| / Real) × 100\nInterpretação: Quanto mais próximo de 100%, melhor a aderência do modelo.'}
          >
            <header className="forecast__metric-header">
              <span className="forecast__metric-title">Taxa de Acuracidade</span>
              <Target className="forecast__metric-icon" size={18} />
            </header>
            <strong className="forecast__metric-value">{scenarioDashboardMetrics.accuracyPct.toFixed(1)}%</strong>
            <span className="forecast__metric-helper">Percentual de acuracidade do cenário</span>
          </article>

          <article
            className="forecast__metric-card"
            data-tooltip={'Fórmula: MAPE = média(|Real - Prev| / Real) × 100\nInterpretação: Quanto menor o MAPE, melhor a qualidade da previsão; 0% é perfeito.'}
          >
            <header className="forecast__metric-header">
              <span className="forecast__metric-title">MAPE</span>
              <TrendingUp className="forecast__metric-icon" size={18} />
            </header>
            <strong className="forecast__metric-value">{scenarioDashboardMetrics.mapePct.toFixed(1)}%</strong>
            <span className="forecast__metric-helper">Erro percentual absoluto médio</span>
          </article>

          <article
            className="forecast__metric-card"
            data-tooltip={'Fórmula: Crescimento = ((Valor_final - Valor_inicial) / Valor_inicial) × 100\nInterpretação: Valor positivo indica crescimento; negativo indica queda.'}
          >
            <header className="forecast__metric-header">
              <span className="forecast__metric-title">Taxa de Crescimento</span>
              <BarChart3 className="forecast__metric-icon" size={18} />
            </header>
            <strong className="forecast__metric-value">{scenarioDashboardMetrics.growthPct >= 0 ? '+' : ''}{scenarioDashboardMetrics.growthPct.toFixed(1)}%</strong>
            <span className="forecast__metric-helper">Variação vs. início da série</span>
          </article>

          <article
            className="forecast__metric-card"
            data-tooltip={'Fórmula: Índice de Sazonalidade = (Valor no período / Média da série) × 100\nInterpretação: 100% = nível médio; >100% acima; <100% abaixo.'}
          >
            <header className="forecast__metric-header">
              <span className="forecast__metric-title">Índice de Sazonalidade</span>
              <CheckCircle className="forecast__metric-icon" size={18} />
            </header>
            <strong className="forecast__metric-value">{scenarioDashboardMetrics.seasonalIndex.toFixed(2)}%</strong>
            <span className="forecast__metric-helper">Índice relativo ao mês atual</span>
          </article>
          </div>
        </section>

        <section className="forecast__card">
          <header className="forecast__card-header">
            <div>
              <h2 className="forecast__card-title">Visualização da Previsão</h2>
              <p className="forecast__card-subtitle">
                Compare histórico e principais modelos de previsão.
              </p>
            </div>
          </header>

          <div className="forecast__chart">
            {chartData.length > 0 ? (
              <ResponsiveContainer>
                <LineChart data={chartData} margin={{ top: 8, right: 16, left: 8, bottom: 72 }}>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e5e7eb" />
                  <XAxis dataKey="month" tickLine={false} axisLine={false} tickMargin={18} />
                  <YAxis tickLine={false} axisLine={false} tickMargin={18} width={80} />
                  <Tooltip
                    contentStyle={{ borderRadius: 12, border: '1px solid #e5e7eb' }}
                    formatter={(value: unknown, name: string | number) => [
                      Number(value ?? 0).toLocaleString('pt-BR'),
                      legendLabels[String(name)] ?? String(name),
                    ]}
                    labelFormatter={(label) => `Período: ${label}`}
                  />
                  <ReferenceLine x={todayLabel} stroke="#9CA3AF" strokeDasharray="4 4" ifOverflow="extendDomain" />
                  <Brush
                    dataKey="month"
                    startIndex={brushStartIndex}
                    endIndex={brushEndIndex}
                    height={14}
                    travellerWidth={6}
                    stroke="rgba(151, 73, 0, 0.35)"
                    fill="rgba(151, 73, 0, 0.06)"
                  />
                  <Legend verticalAlign="bottom" content={renderLegend} wrapperStyle={{ marginTop: 12 }} />
                  <Line
                    type="monotone"
                    dataKey="history"
                    stroke={legendColors.history}
                    strokeWidth={2}
                    dot={{ r: 3 }}
                    name={legendLabels.history}
                    hide={hiddenLines.history}
                  />
                  {models.map((model) => (
                    <Line
                      key={model}
                      type="monotone"
                      dataKey={model}
                      stroke={legendColors[model]}
                      strokeWidth={2}
                      dot={{ r: 3 }}
                      connectNulls
                      name={legendLabels[model]}
                      hide={hiddenLines[model]}
                    />
                  ))}
                </LineChart>
              </ResponsiveContainer>
            ) : (
              <div className="forecast__empty-state">
                Nenhum dado de previsão disponível para o cenário selecionado.
              </div>
            )}
          </div>
        </section>

        <section className="forecast__card">
          <header className="forecast__card-header forecast__card-header--table">
            <div>
              <h2 className="forecast__card-title">Dados de Previsão</h2>
              <p className="forecast__card-subtitle">
                Distribuição detalhada por família, tipo de produto e SKU.
              </p>
            </div>

            <div className="forecast__table-actions">
              <button
                type="button"
                className="forecast__button forecast__button--ghost forecast__button--filter"
                title="Filtrar"
                aria-label="Filtrar"
                onClick={() => setIsFilterOpen(true)}
              >
                <Filter size={18} />
                <span>Filtro</span>
              </button>

              <button
                type="button"
                className="forecast__button forecast__button--primary"
                onClick={() => {
                  setActionState(INITIAL_ACTION_STATE);
                  setIsForecastDialogOpen(true);
                }}
              >
                <Plus size={18} />
                <span>Nova previsão</span>
              </button>
              {totalPages > 1 && (
                <div className="forecast__pagination">
                  <button
                    type="button"
                    className="forecast__button forecast__button--icon"
                    onClick={() => setCurrentPage((page) => Math.max(0, page - 1))}
                    disabled={currentPage === 0}
                  >
                    <ChevronLeft size={16} />
                  </button>
                  <span className="forecast__pagination-info">
                    Página {currentPage + 1} de {totalPages}
                  </span>
                  <button
                    type="button"
                    className="forecast__button forecast__button--icon"
                    onClick={() => setCurrentPage((page) => Math.min(totalPages - 1, page + 1))}
                    disabled={currentPage >= totalPages - 1}
                  >
                    <ChevronRight size={16} />
                  </button>
                </div>
              )}

              <button
                type="button"
                className="forecast__button forecast__button--ghost"
                onClick={handleSave}
                disabled={isSavingConsensus}
              >
                {isSavingConsensus ? (
                  <Loader2 className="forecast__spinner" size={16} />
                ) : (
                  <Save size={18} />
                )}
                <span>{isSavingConsensus ? 'Salvando...' : 'Salvar'}</span>
              </button>
            </div>
          </header>

          <div className="forecast__table-wrapper">
            <table className="forecast__table">
              <thead>
                <tr>
                  <th className="forecast__table-heading forecast__table-heading--product">Produto</th>
                  <th className="forecast__table-heading forecast__table-heading--share">Share</th>
                  {paginatedDateHeaders.map((header) => (
                    <th key={header} className="forecast__table-heading forecast__table-heading--numeric">
                      {header}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {editableTableData.length > 0 ? (
                  editableTableData.map((family) => (
                    <CollapsibleRow
                      key={family.name}
                      item={family}
                      dateHeaders={paginatedDateHeaders}
                      onQuantityChange={handleQuantityChange}
                    />
                  ))
                ) : (
                  <tr>
                    <td
                      colSpan={paginatedDateHeaders.length + 2}
                      className="forecast__table-empty-state"
                    >
                      Nenhum dado de previsão encontrado para o cenário selecionado.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </section>
      </div>

      {isFilterOpen &&
        createPortal(
          (
            <div
              className="forecast__filter-backdrop"
              onClick={() => setIsFilterOpen(false)}
            >
              <aside
                className="forecast__filter-drawer"
                role="dialog"
                aria-modal="true"
                aria-label="Filtros"
                onClick={(e) => e.stopPropagation()}
              >
                <header className="forecast__filter-header">
                  <h2 className="forecast__filter-title">Filtros</h2>
                </header>
                <div className="forecast__filter-body">
                  <div className="forecast__field">
                    <label htmlFor="filter-scenario">Cenário</label>
                    <select
                      id="filter-scenario"
                      value={tempSelectedScenario || selectedScenario}
                      onChange={(event) => setTempSelectedScenario(event.target.value)}
                      className="forecast__select"
                      disabled={scenarios.length === 0}
                    >
                      {scenarios.map((scenario) => (
                        <option key={scenario} value={scenario}>
                          {scenario}
                        </option>
                      ))}
                    </select>
                  </div>
                  <section>
                    <h3 style={{ fontSize: 14, marginBottom: 8 }}>Data flexível</h3>
                    <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginBottom: 12 }}>
                      {[1, 3, 6, 12].map((m) => (
                        <button
                          key={`q-${m}`}
                          type="button"
                          className={`forecast__button forecast__button--ghost${tempQuickMonths === m ? ' forecast__button--active' : ''}`}
                          onClick={() => applyQuickMonths(m)}
                        >
                          {m} {m === 1 ? 'mês' : 'meses'}
                        </button>
                      ))}
                    </div>
                    <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
                      <label className="forecast__field">
                        <span style={{ display: 'block', fontSize: 12, color: '#6b7280', marginBottom: 4 }}>De</span>
                        <div className="forecast__date-input" style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                          <input type="date" value={tempCustomRange.start} onChange={(e) => setTempCustomRange((prev) => ({ ...prev, start: e.target.value }))} />
                          <Calendar size={16} />
                        </div>
                      </label>
                      <label className="forecast__field">
                        <span style={{ display: 'block', fontSize: 12, color: '#6b7280', marginBottom: 4 }}>Até</span>
                        <div className="forecast__date-input" style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                          <input type="date" value={tempCustomRange.end} onChange={(e) => setTempCustomRange((prev) => ({ ...prev, end: e.target.value }))} />
                          <Calendar size={16} />
                        </div>
                      </label>
                    </div>
                  </section>
                </div>
                <footer className="forecast__filter-footer">
                  <button
                    type="button"
                    className="forecast__button forecast__button--ghost"
                    onClick={() => setIsFilterOpen(false)}
                  >
                    Fechar
                  </button>
                  <button
                    type="button"
                    className="forecast__button forecast__button--primary"
                    onClick={applyFilters}
                  >
                    Aplicar
                  </button>
                </footer>
              </aside>
            </div>
          ),
          document.body,
        )}

      {isForecastDialogOpen &&
        createPortal(
          (
            <div className="forecast__dialog-backdrop">
              <div className="forecast__dialog" role="dialog" aria-modal="true">
            <header className="forecast__dialog-header">
              <h2>Configurar Cenário de Previsão</h2>
              <p>Defina os parâmetros para a execução da sua previsão.</p>
            </header>

            <form ref={formRef} className="forecast__dialog-form" onSubmit={handleForecastSubmit}>
              <div className="forecast__field">
                <label htmlFor="nome-cenario">Nome do Cenário</label>
                <input
                  id="nome-cenario"
                  name="nome-cenario"
                  type="text"
                  value={actionState.scenario ?? ''}
                  onChange={(event) =>
                    setActionState((previous) => ({
                      ...previous,
                      scenario: event.target.value,
                    }))
                  }
                  placeholder="Ex: Cenário Otimista"
                  required
                />
                {fieldErrors?.nome_cenario && (
                  <span className="forecast__field-error">{fieldErrors.nome_cenario[0]}</span>
                )}
              </div>

              <div className="forecast__field">
                <label htmlFor="horizonte">Horizonte (meses)</label>
                <input
                  id="horizonte"
                  name="horizonte"
                  type="number"
                  min={1}
                  value={horizon}
                  onChange={(event) => setHorizon(event.target.value)}
                  required
                />
                {fieldErrors?.horizonte && (
                  <span className="forecast__field-error">{fieldErrors.horizonte[0]}</span>
                )}
              </div>

              <div className="forecast__field">
                <label htmlFor="granularidade">Granularidade</label>
                <select
                  id="granularidade"
                  name="granularidade"
                  value={granularity}
                  onChange={(event) => setGranularity(event.target.value as typeof granularity)}
                >
                  <option value="D">Dia</option>
                  <option value="W">Semana</option>
                  <option value="M">Mês</option>
                </select>
                {fieldErrors?.granularidade && (
                  <span className="forecast__field-error">{fieldErrors.granularidade[0]}</span>
                )}
              </div>

              <div className="forecast__field">
                <label htmlFor="agregacao">Agregação</label>
                <select
                  id="agregacao"
                  name="agregacao"
                  value={aggregation}
                  onChange={(event) =>
                    setAggregation(event.target.value as typeof aggregation)
                  }
                >
                  <option value="FAMILIA">Família</option>
                  <option value="TIPOPRODUTO">Tipo</option>
                  <option value="SKU">SKU</option>
                </select>
                {fieldErrors?.agregacao && (
                  <span className="forecast__field-error">{fieldErrors.agregacao[0]}</span>
                )}
              </div>

              <footer className="forecast__dialog-footer">
                <button
                  type="button"
                  className="forecast__button forecast__button--ghost"
                  onClick={() => {
                    setIsForecastDialogOpen(false);
                    setActionState(INITIAL_ACTION_STATE);
                  }}
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  className="forecast__button forecast__button--primary"
                  disabled={isGeneratingForecast}
                >
                  {isGeneratingForecast && <Loader2 className="forecast__spinner" size={16} />}
                  <span>{isGeneratingForecast ? 'Gerando...' : 'Gerar'}</span>
                </button>
              </footer>
            </form>
              </div>
            </div>
          ),
          document.body,
        )}
    </div>
  );
};

Forecast.displayName = 'Forecast';

export default Forecast;
