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
} from 'recharts';
import type { Props as LegendContentProps } from 'recharts/types/component/DefaultLegendContent';
import { format, parseISO, startOfWeek, parse } from 'date-fns';

import {
  runForecast,
  saveForecast,
  type ForecastActionState,
  type RunForecastPayload,
  type SaveForecastEntry,
} from './actions';
import { useToastification } from '@/components/Toastification/providers/ToastificationProvider';

import type { ForecastProps } from './types';

import './styles.scss';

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

const BASE_CHART_TEMPLATE: BaseChartTemplateItem[] = [
  { data: '2024-01-01', faturamento: 118000, previsao: 122000, modelo: 'Modelo A', bestmodel: true, erro_absoluto: 4000 },
  { data: '2024-01-01', faturamento: 118000, previsao: 119500, modelo: 'Modelo B', bestmodel: false, erro_absoluto: 2500 },
  { data: '2024-02-01', faturamento: 121500, previsao: 124800, modelo: 'Modelo A', bestmodel: true, erro_absoluto: 3300 },
  { data: '2024-02-01', faturamento: 121500, previsao: 120900, modelo: 'Modelo B', bestmodel: false, erro_absoluto: 2600 },
  { data: '2024-03-01', faturamento: 125200, previsao: 128400, modelo: 'Modelo A', bestmodel: true, erro_absoluto: 3200 },
  { data: '2024-03-01', faturamento: 125200, previsao: 123600, modelo: 'Modelo B', bestmodel: false, erro_absoluto: 2800 },
  { data: '2024-04-01', faturamento: 129000, previsao: 132500, modelo: 'Modelo A', bestmodel: true, erro_absoluto: 3500 },
  { data: '2024-04-01', faturamento: 129000, previsao: 126800, modelo: 'Modelo B', bestmodel: false, erro_absoluto: 3100 },
  { data: '2024-05-01', faturamento: 131400, previsao: 135200, modelo: 'Modelo A', bestmodel: true, erro_absoluto: 3200 },
  { data: '2024-05-01', faturamento: 131400, previsao: 129100, modelo: 'Modelo B', bestmodel: false, erro_absoluto: 2900 },
  { data: '2024-06-01', faturamento: 134800, previsao: 138600, modelo: 'Modelo A', bestmodel: true, erro_absoluto: 3800 },
  { data: '2024-06-01', faturamento: 134800, previsao: 132400, modelo: 'Modelo B', bestmodel: false, erro_absoluto: 3100 },
];

const BASE_MONTHS = [
  '2024-01-01',
  '2024-02-01',
  '2024-03-01',
  '2024-04-01',
  '2024-05-01',
  '2024-06-01',
];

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

const TABLE_STRUCTURE: TableStructureFamily[] = [
  {
    name: 'Bebidas',
    types: [
      {
        name: 'Refrigerantes',
        share: 0.62,
        skus: [
          {
            code: 'REF-001',
            share: 0.55,
            forecast: [42000, 43200, 44500, 45200, 46100, 47000],
            actual: [41000, 42100, 43600, 44000, 45000, 45800],
          },
          {
            code: 'REF-002',
            share: 0.45,
            forecast: [31000, 32000, 33200, 34000, 34700, 35400],
            actual: [30200, 31000, 32100, 32800, 33400, 34000],
          },
        ],
      },
      {
        name: 'Sucos',
        share: 0.38,
        skus: [
          {
            code: 'SUC-001',
            share: 0.58,
            forecast: [28000, 28600, 29200, 30000, 30700, 31500],
            actual: [27200, 27900, 28500, 29200, 29800, 30500],
          },
          {
            code: 'SUC-002',
            share: 0.42,
            forecast: [21000, 21600, 22200, 22800, 23300, 23800],
            actual: [20400, 21000, 21500, 22000, 22500, 22900],
          },
        ],
      },
    ],
  },
  {
    name: 'Snacks',
    types: [
      {
        name: 'Salgados',
        share: 0.57,
        skus: [
          {
            code: 'SAL-001',
            share: 0.52,
            forecast: [26000, 26800, 27500, 28300, 28900, 29600],
            actual: [25200, 26000, 26800, 27400, 28000, 28600],
          },
          {
            code: 'SAL-002',
            share: 0.48,
            forecast: [19500, 20200, 20800, 21400, 22000, 22500],
            actual: [18900, 19500, 20100, 20600, 21000, 21400],
          },
        ],
      },
      {
        name: 'Doces',
        share: 0.43,
        skus: [
          {
            code: 'DOC-001',
            share: 0.6,
            forecast: [18000, 18600, 19100, 19700, 20200, 20800],
            actual: [17400, 18000, 18400, 18900, 19400, 19900],
          },
          {
            code: 'DOC-002',
            share: 0.4,
            forecast: [13500, 14000, 14500, 15000, 15400, 15900],
            actual: [13000, 13400, 13800, 14200, 14600, 15000],
          },
        ],
      },
    ],
  },
];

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

const INITIAL_SCENARIOS = ['Cenário Base', 'Cenário Alternativo'];
const INITIAL_CHART_ITEMS = [
  ...generateChartItems('Cenário Base', 1, 0),
  ...generateChartItems('Cenário Alternativo', 1.07, 1),
];
const INITIAL_TABLE_ITEMS = [
  ...generateTableItems('Cenário Base', 1, 'base'),
  ...generateTableItems('Cenário Alternativo', 1.05, 'alt'),
];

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

  const [scenarios, setScenarios] = useState<string[]>(INITIAL_SCENARIOS);
  const [selectedScenario, setSelectedScenario] = useState<string>(INITIAL_SCENARIOS[0] ?? '');

  const [granularity, setGranularity] = useState<'D' | 'W' | 'M'>('M');
  const [horizon, setHorizon] = useState<string>('12');
  const [aggregation, setAggregation] = useState<'FAMILIA' | 'TIPOPRODUTO' | 'SKU'>('FAMILIA');
  const [isForecastDialogOpen, setIsForecastDialogOpen] = useState(false);
  const [isFilterOpen, setIsFilterOpen] = useState(false);

  const [currentPage, setCurrentPage] = useState(0);

  const [apiChartData, setApiChartData] = useState<ForecastApiItem[]>(INITIAL_CHART_ITEMS);
  const [tableData, setTableData] = useState<DisaggregatedForecastItem[]>(INITIAL_TABLE_ITEMS);
  const [editableTableData, setEditableTableData] = useState<DataRow[]>([]);

  const [actionState, setActionState] = useState<ForecastActionState>(INITIAL_ACTION_STATE);
  const [isGeneratingForecast, setIsGeneratingForecast] = useState(false);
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
    if (!selectedScenario && scenarios.length > 0) {
      setSelectedScenario(scenarios[0]);
    }
  }, [scenarios, selectedScenario]);

  const processed = useMemo(() => {
    if (!selectedScenario) {
      return { headers: [] as string[], rows: [] as DataRow[], granularity: 'M' as const };
    }

    const filtered = tableData.filter((item) => item.cenario === selectedScenario);
    if (filtered.length === 0) {
      return { headers: [] as string[], rows: [] as DataRow[], granularity: 'M' as const };
    }

    const scenarioGranularity = filtered[0].granularidade as 'D' | 'W' | 'M';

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

    const headersSet = new Set<string>();
    filtered.forEach((item) => {
      headersSet.add(formatHeader(parseISO(item.data)));
    });
    const headers = Array.from(headersSet).sort(sortHeaders);

    const families = new Map<
      string,
      Map<string, Map<string, DisaggregatedForecastItem[]>>
    >();

    filtered.forEach((item) => {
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
  }, [selectedScenario, tableData]);

  useEffect(() => {
    setEditableTableData(JSON.parse(JSON.stringify(processed.rows)) as DataRow[]);
  }, [processed.rows]);

  const headersKey = useMemo(() => processed.headers.join('|'), [processed.headers]);

  useEffect(() => {
    setCurrentPage(0);
  }, [headersKey]);

  const dateHeaders = processed.headers;

  const {
    chartData,
    models,
    accuracy,
    trend,
    bias,
    confidence,
    legendLabels,
    legendColors,
  } = useMemo(() => {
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

    const aggregated = filtered.reduce(
      (
        acc: Record<string, { monthLabel: string; history: number | null; [key: string]: number | string | null }>,
        item,
      ) => {
        const date = new Date(item.data);
        const monthKey = format(date, 'yyyy-MM');
        if (!acc[monthKey]) {
          acc[monthKey] = {
            monthLabel: format(date, 'MM/yy'),
            history: null,
          };
          uniqueModels.forEach((model) => {
            acc[monthKey][model] = null;
          });
        }

        if (item.previsao && item.previsao !== 0) {
          const current = (acc[monthKey][item.modelo] as number | null) ?? 0;
          acc[monthKey][item.modelo] = current + item.previsao;
        }

        return acc;
      },
      {},
    );

    const historyValues = filtered.reduce(
      (acc: Record<string, Set<number>>, item) => {
        const monthKey = format(new Date(item.data), 'yyyy-MM');
        if (item.faturamento !== null && item.faturamento !== undefined) {
          if (!acc[monthKey]) {
            acc[monthKey] = new Set();
          }
          acc[monthKey].add(item.faturamento);
        }
        return acc;
      },
      {},
    );

    Object.entries(aggregated).forEach(([monthKey, value]) => {
      if (historyValues[monthKey]) {
        const faturamentos = Array.from(historyValues[monthKey]);
        value.history = faturamentos.reduce((sum, current) => sum + current, 0);
      }
    });

    const formattedChartData = Object.entries(aggregated)
      .sort(([aKey], [bKey]) => aKey.localeCompare(bKey))
      .map(([, value]) => {
        const item: ChartDataItem = {
          month: value.monthLabel as string,
          history: (value.history as number | null) ?? null,
        };
        uniqueModels.forEach((model) => {
          item[model] = (value[model] as number) ?? null;
        });
        return item;
      });

    const bestModelData = filtered.filter((item) => item.bestmodel);

    let calculatedAccuracy = 0;
    let calculatedTrend = 0;
    let calculatedBias = 0;
    let calculatedConfidence = 0;

    const mapeData = bestModelData.filter(
      (item) => item.faturamento !== null && item.faturamento! > 0 && item.erro_absoluto !== null,
    );

    if (mapeData.length > 0) {
      const percentageErrors = mapeData.map(
        (item) => (item.erro_absoluto as number) / (item.faturamento as number),
      );
      const mape =
        percentageErrors.reduce((sum, current) => sum + current, 0) / percentageErrors.length;
      calculatedAccuracy = (1 - mape) * 100;
      calculatedConfidence = calculatedAccuracy;
    }

    const sortedBestModel = [...bestModelData].sort(
      (a, b) => new Date(a.data).getTime() - new Date(b.data).getTime(),
    );
    if (sortedBestModel.length > 1) {
      const firstValue = sortedBestModel[0].previsao;
      const lastValue = sortedBestModel[sortedBestModel.length - 1].previsao;
      if (firstValue > 0) {
        calculatedTrend = ((lastValue - firstValue) / firstValue) * 100;
      }
    }

    const biasData = bestModelData.filter((item) => item.faturamento !== null);
    if (biasData.length > 0) {
      const sumForecast = biasData.reduce((sum, item) => sum + item.previsao, 0);
      const sumActual = biasData.reduce((sum, item) => sum + (item.faturamento as number), 0);
      if (sumActual > 0) {
        calculatedBias = ((sumForecast - sumActual) / sumActual) * 100;
      }
    }

    return {
      chartData: formattedChartData,
      models: uniqueModels,
      accuracy: calculatedAccuracy,
      trend: calculatedTrend,
      bias: calculatedBias,
      confidence: calculatedConfidence,
      legendLabels: legendLabelsMap,
      legendColors: legendColorsMap,
    };
  }, [apiChartData, selectedScenario]);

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

    const result = await saveForecast(payload);

    if (result.error) {
      showToast({
        variant: 'error',
        title: 'Erro ao salvar',
        description: result.error,
      });
    } else {
      showToast({
        variant: 'success',
        title: 'Sucesso',
        description: result.message,
      });
    }
  }, [editableTableData, processed.granularity, selectedScenario, showToast, tableData]);

  const handleForecastSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    const formData = new FormData(event.currentTarget);

    const payload: RunForecastPayload = {
      nome_cenario: String(formData.get('nome-cenario') ?? ''),
      horizonte: String(formData.get('horizonte') ?? ''),
      granularidade: String(formData.get('granularidade') ?? 'M') as RunForecastPayload['granularidade'],
      agregacao: String(formData.get('agregacao') ?? 'FAMILIA') as RunForecastPayload['agregacao'],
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
                value={selectedScenario}
                onChange={(event) => setSelectedScenario(event.target.value)}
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

        <section className="forecast__metric-grid">
          <article className="forecast__metric-card">
            <header className="forecast__metric-header">
              <span className="forecast__metric-title">Acurácia</span>
              <Target className="forecast__metric-icon" size={18} />
            </header>
            <strong className="forecast__metric-value">{accuracy.toFixed(1)}%</strong>
            <span className="forecast__metric-helper">vs. Mês Anterior</span>
          </article>

          <article className="forecast__metric-card">
            <header className="forecast__metric-header">
              <span className="forecast__metric-title">Tendência</span>
              <TrendingUp className="forecast__metric-icon" size={18} />
            </header>
            <strong className="forecast__metric-value">
              {trend >= 0 ? '+' : ''}
              {trend.toFixed(1)}%
            </strong>
            <span className="forecast__metric-helper">Crescimento projetado</span>
          </article>

          <article className="forecast__metric-card">
            <header className="forecast__metric-header">
              <span className="forecast__metric-title">Bias</span>
              <BarChart3 className="forecast__metric-icon" size={18} />
            </header>
            <strong className="forecast__metric-value">{bias.toFixed(1)}%</strong>
            <span className="forecast__metric-helper">Previsão vs. Realizado</span>
          </article>

          <article className="forecast__metric-card">
            <header className="forecast__metric-header">
              <span className="forecast__metric-title">Confiança</span>
              <CheckCircle className="forecast__metric-icon" size={18} />
            </header>
            <strong className="forecast__metric-value">{confidence.toFixed(1)}%</strong>
            <span className="forecast__metric-helper">Nível de confiança do modelo</span>
          </article>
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
                <LineChart data={chartData}>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e5e7eb" />
                  <XAxis dataKey="month" tickLine={false} axisLine={false} tickMargin={12} />
                  <YAxis tickLine={false} axisLine={false} tickMargin={12} width={80} />
                  <Tooltip
                    contentStyle={{ borderRadius: 12, border: '1px solid #e5e7eb' }}
                    formatter={(value: unknown, name: string | number) => [
                      Number(value ?? 0).toLocaleString('pt-BR'),
                      legendLabels[String(name)] ?? String(name),
                    ]}
                    labelFormatter={(label) => `Período: ${label}`}
                  />
                  <Legend verticalAlign="bottom" content={renderLegend} />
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
              >
                <Save size={18} />
                <span>Salvar</span>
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
                      value={selectedScenario}
                      onChange={(event) => setSelectedScenario(event.target.value)}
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
                    onClick={() => setIsFilterOpen(false)}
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



