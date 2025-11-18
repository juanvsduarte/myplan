import React from 'react';

import {
  ResponsiveContainer,
  ComposedChart,
  CartesianGrid,
  XAxis,
  YAxis,
  Tooltip,
  Legend,
  Area,
  Bar,
  Line,
} from 'recharts';
import { AlertTriangle, CheckCircle, Target, Factory, Truck, ArrowUp, ArrowDown, ArrowUpDown, Filter, FilterX, Columns } from 'lucide-react';

import { Button } from '@/components/Button';
import DropdownSelect from '@/components/Select/main';
import type { DropdownOption } from '@/components/Select';
import { Input } from '@/components/Input';
import { Switch } from '@/components/Switch';
import { Drawer } from '@/components/Drawer';
import { useHttpClient } from '@/hooks/HttpClient/useHttpClient';
import { useToastification } from '@/components/Toastification';
import { format, parseISO } from 'date-fns';

import type { MpsProps, MpsApiItem, SortDirection } from './types';

import './styles.scss';

// Palette for resource colors (used for bars/lines)
const RESOURCE_COLORS = ['#f97316', '#f59e0b', '#10b981', '#60a5fa', '#a78bfa', '#ef4444', '#06b6d4', '#f43f5e'];

const sanitizeKey = (s: string) => String(s).replace(/[^a-zA-Z0-9_]/g, '_');

const BASE_MPS_URL = '/api/mps';
const ITEMS_PER_PAGE_OPTIONS = [10, 20, 30, 50, 100] as const;
const MASK_MPS: boolean = (() => {
  const env = (import.meta as unknown as { env?: Record<string, unknown> })?.env;
  const raw = String(env?.VITE_MASK_MPS ?? '').toLowerCase();
  return raw === 'true';
})();

type ColumnKey = keyof MpsApiItem | 'status';

type SortConfig = {
  key: ColumnKey;
  direction: SortDirection;
} | null;

const numericKeys: Array<keyof MpsApiItem> = [
  'Demanda',
  'EstoqueInicial',
  'NecessidadeLiquida',
  'ProducaoPlanejada',
  'EstoqueFinal',
  'EstoqueMinimo',
  'EstoqueAlvo',
  'Forecast',
  'Faturamento',
  'Carteira',
  'capacidade',
];
const dateKeys: Array<keyof MpsApiItem> = ['Data', 'DataInicioProducao'];
const isNumericKey = (key: ColumnKey): key is keyof MpsApiItem => (numericKeys as Array<ColumnKey>).includes(key);
const isDateKey = (key: ColumnKey): key is keyof MpsApiItem => (dateKeys as Array<ColumnKey>).includes(key);

const displayLabels: Record<ColumnKey, string> = {
  IdMPS: 'Identificador MPS',
  Item: 'SKU',
  Descricao: 'Descrição',
  Data: 'Data',
  Demanda: 'Demanda',
  EstoqueInicial: 'Estoque Inicial',
  NecessidadeLiquida: 'Necessidade Líquida',
  ProducaoPlanejada: 'MPS',
  DataInicioProducao: 'Data Início',
  EstoqueFinal: 'Estoque Final',
  EstoqueMinimo: 'Estoque Mínimo',
  EstoqueAlvo: 'Estoque Alvo',
  Forecast: 'Previsão',
  Faturamento: 'Faturamento',
  Carteira: 'Carteira',
  capacidade: 'Horas',
  recurso: 'Recurso',
  AccountId: 'Account',
  SiteId: 'Site',
  cenario: 'Cenário',
  status: 'Status',
};

const tableColumns: ColumnKey[] = [
  'Item',
  'Descricao',
  'Data',
  'EstoqueInicial',
  'Demanda',
  'ProducaoPlanejada',
  'EstoqueFinal',
  'EstoqueMinimo',
  'EstoqueAlvo',
  'capacidade',
  'recurso',
  'status',
];

type ColumnType = 'numeric' | 'date' | 'text';

type GranularidadeValue = 'diario' | 'semanal' | 'mensal';

const GRANULARIDADE_LABELS: Record<GranularidadeValue, string> = {
  diario: 'Dia',
  semanal: 'Semana',
  mensal: 'Mês',
};

type StringFilterOperator = 'contains' | 'notContains' | 'equals' | 'startsWith' | 'endsWith';
type NumberFilterOperator = 'eq' | 'gt' | 'gte' | 'lt' | 'lte';
type DateFilterOperator = 'eq' | 'before' | 'after';
type FilterOperator = StringFilterOperator | NumberFilterOperator | DateFilterOperator;

type ColumnFilter = {
  operator: FilterOperator;
  value: string;
  selectedValues?: string[];
};

const FILTER_OPTIONS: Record<ColumnType, Array<{ value: FilterOperator; label: string }>> = {
  text: [
    { value: 'contains', label: 'Contém' },
    { value: 'notContains', label: 'Não contém' },
    { value: 'equals', label: 'Igual a' },
    { value: 'startsWith', label: 'Começa com' },
    { value: 'endsWith', label: 'Termina com' },
  ],
  numeric: [
    { value: 'eq', label: 'Igual a' },
    { value: 'gt', label: 'Maior que' },
    { value: 'gte', label: 'Maior ou igual' },
    { value: 'lt', label: 'Menor que' },
    { value: 'lte', label: 'Menor ou igual' },
  ],
  date: [
    { value: 'eq', label: 'Igual a' },
    { value: 'before', label: 'Antes de' },
    { value: 'after', label: 'Depois de' },
  ],
};

const DEFAULT_OPERATOR: Record<ColumnType, FilterOperator> = {
  text: 'contains',
  numeric: 'eq',
  date: 'eq',
};

const getColumnType = (key: ColumnKey): ColumnType => {
  if (key !== 'status' && isNumericKey(key)) return 'numeric';
  if (key !== 'status' && isDateKey(key)) return 'date';
  return 'text';
};

const parseFilterNumber = (value: string): number | null => {
  const trimmed = value.trim();
  if (!trimmed) return null;
  const usesComma = trimmed.includes(',') && trimmed.lastIndexOf(',') > trimmed.lastIndexOf('.');
  const normalized = usesComma ? trimmed.replace(/\./g, '').replace(',', '.') : trimmed;
  const parsed = Number(normalized);
  return Number.isFinite(parsed) ? parsed : null;
};

const normalizeText = (value: unknown) => String(value ?? '').toLowerCase();


const mapPlannerGridItems = (items: any[]): MpsApiItem[] => {
  return (items ?? []).map((x) => {
    const id = x?.id;
    const itemCode = x?.item?.code;
    const itemDesc = x?.description ?? x?.item?.description;
    const demandDate = x?.demandDate;
    const openingStock = x?.openingStock;
    const demandOrder = x?.demandOrder;
    const totalDemand = x?.totalDemand;
    const mpsVal = x?.mps;
    const closingStock = x?.closingStock;
    const forecast = x?.forecast;
    const resourceName = x?.resource?.name;
    const capacityUsed = x?.capacityUsed;
    const targetCoverage = x?.targetCoverage;
    const minimumCoverage = x?.minimumCoverage;
    const accountId = x?.accountId;
    const siteId = x?.siteId;
    return {
      IdMPS: String(id ?? ''),
      Item: String(itemCode ?? ''),
      Descricao: String(itemDesc ?? ''),
      Data: demandDate ? format(parseISO(String(demandDate)), 'yyyy-MM-dd') : '',
      Demanda: Number(totalDemand ?? demandOrder ?? 0),
      EstoqueInicial: Number(openingStock ?? 0),
      NecessidadeLiquida: Math.max(0, Number(totalDemand ?? 0) - Number(mpsVal ?? 0)),
      ProducaoPlanejada: Number(mpsVal ?? 0),
      DataInicioProducao: demandDate ? format(parseISO(String(demandDate)), 'yyyy-MM-dd') : '',
      EstoqueFinal: Number(closingStock ?? 0),
      EstoqueMinimo: Number(minimumCoverage ?? 0),
      EstoqueAlvo: Number(targetCoverage ?? Number.POSITIVE_INFINITY),
      Forecast: Number(forecast ?? 0),
      Faturamento: 0,
      Carteira: 0,
      capacidade: Number(capacityUsed ?? 0),
      recurso: String(resourceName ?? ''),
      AccountId: String(accountId ?? ''),
      SiteId: String(siteId ?? ''),
      cenario: '',
    } as MpsApiItem;
  });
};


const evaluateFilter = (item: MpsApiItem, key: ColumnKey, filter: ColumnFilter): boolean => {
  const rawValue = filter.value.trim();
  const selectedValues = Array.isArray(filter.selectedValues) ? filter.selectedValues : [];
  if (!rawValue && selectedValues.length === 0) return true;

  if (key === 'status') {
    const statusLabel = normalizeText(getStatus(item).label);
    const statusNorm = statusLabel.trim();
    const target = rawValue.toLowerCase();
    if (selectedValues.length) {
      const set = new Set(selectedValues.map((v) => normalizeText(v).trim()));
      return set.has(statusNorm);
    }
    switch (filter.operator) {
      case 'equals':
        return statusLabel === target;
      case 'startsWith':
        return statusLabel.startsWith(target);
      case 'endsWith':
        return statusLabel.endsWith(target);
      case 'notContains':
        return !statusLabel.includes(target);
      case 'contains':
      default:
        return statusLabel.includes(target);
    }
  }

  if (isDateKey(key)) {
    const itemValue = readField(item, key);
    const itemDateMs = Date.parse(String(itemValue ?? ''));
    const filterDateMs = Date.parse(rawValue);
    if (Number.isNaN(itemDateMs)) return false;
    if (Number.isNaN(filterDateMs)) return true;
    const itemDate = new Date(itemDateMs);
    const filterDate = new Date(filterDateMs);
    switch (filter.operator) {
      case 'before':
        return itemDate < filterDate;
      case 'after':
        return itemDate > filterDate;
      case 'equals':
      case 'contains':
      case 'startsWith':
      case 'endsWith':
      default:
        return format(itemDate, 'yyyy-MM-dd') === format(filterDate, 'yyyy-MM-dd');
    }
  }

  if (isNumericKey(key)) {
    const itemValue = readField(item, key);
    const numericItem = typeof itemValue === 'number' ? itemValue : parseFilterNumber(String(itemValue ?? ''));
    const numericFilter = parseFilterNumber(rawValue);
    if (numericItem == null) return false;
    if (numericFilter == null) return true;
    switch (filter.operator) {
      case 'gt':
        return numericItem > numericFilter;
      case 'gte':
        return numericItem >= numericFilter;
      case 'lt':
        return numericItem < numericFilter;
      case 'lte':
        return numericItem <= numericFilter;
      case 'eq':
      case 'equals':
      case 'contains':
      case 'startsWith':
      case 'endsWith':
      default:
        return numericItem === numericFilter;
    }
  }

  const source = normalizeText(readField(item, key as Exclude<ColumnKey, 'status'>));
  const sourceNorm = source.trim();
  if (selectedValues.length) {
    const set = new Set(selectedValues.map((v) => normalizeText(v).trim()));
    return set.has(sourceNorm);
  }
  const target = rawValue.toLowerCase();
  switch (filter.operator) {
    case 'equals':
      return source === target;
    case 'startsWith':
      return source.startsWith(target);
    case 'endsWith':
      return source.endsWith(target);
    case 'notContains':
      return !source.includes(target);
    case 'contains':
    default:
      return source.includes(target);
  }
};

type FilterMenuProps = {
  columnKey: ColumnKey;
  label: string;
  columnType: ColumnType;
  filter?: ColumnFilter;
  onApply: (key: ColumnKey, next: ColumnFilter | null) => void;
  anchorLeft?: boolean;
  suggestions?: string[];
};

const FilterMenu: React.FC<FilterMenuProps> = ({ columnKey, label, columnType, filter, onApply, anchorLeft, suggestions }) => {
  const [isOpen, setIsOpen] = React.useState<boolean>(false);
  const [draftOperator, setDraftOperator] = React.useState<FilterOperator>(DEFAULT_OPERATOR[columnType]);
  const [draftValue, setDraftValue] = React.useState<string>('');
  const [draftSelectedValues, setDraftSelectedValues] = React.useState<Set<string>>(new Set());
  const containerRef = React.useRef<HTMLDivElement>(null);
  const operatorId = React.useId();
  const valueId = React.useId();

  React.useEffect(() => {
    if (!isOpen) return;
    const handleClick = (event: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(event.target as Node)) {
        setIsOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClick);
    return () => document.removeEventListener('mousedown', handleClick);
  }, [isOpen]);

  React.useEffect(() => {
    if (isOpen) {
      setDraftOperator(filter?.operator ?? DEFAULT_OPERATOR[columnType]);
      setDraftValue(filter?.value ?? '');
      setDraftSelectedValues(new Set(filter?.selectedValues ?? []));
    }
  }, [isOpen, filter, columnType]);

  const isActive = Boolean(filter?.value?.trim() || (filter?.selectedValues?.length ?? 0) > 0);

  const handleApply = () => {
    const value = draftValue.trim();
    const selectedValues = Array.from(draftSelectedValues);
    if (!value && selectedValues.length === 0) {
      onApply(columnKey, null);
    } else {
      onApply(columnKey, { operator: selectedValues.length ? 'equals' : draftOperator, value, selectedValues });
    }
    setIsOpen(false);
  };

  const handleClear = () => {
    setDraftValue('');
    setDraftSelectedValues(new Set());
    onApply(columnKey, null);
    setIsOpen(false);
  };

  const inputType = columnType === 'numeric' ? 'number' : columnType === 'date' ? 'date' : 'search';
  const buttonClassName = isActive ? 'mps-page__filter-button mps-page__filter-button--active' : 'mps-page__filter-button';

  return (
    <div className="mps-page__filter" ref={containerRef}>
      <button
        type="button"
        className={buttonClassName}
        onClick={() => setIsOpen((prev) => !prev)}
        aria-haspopup="dialog"
        aria-expanded={isOpen}
        aria-label={`Filtrar ${label}`}
      >
        <Filter size={14} />
        {isActive && <span className="mps-page__filter-button-indicator" />}
      </button>
      {isOpen && (
        <div className={anchorLeft ? 'mps-page__filter-popover mps-page__filter-popover--anchor-left' : 'mps-page__filter-popover'} role="dialog" aria-label={`Filtro para ${label}`}>
          <div className="mps-page__filter-title">Filtrar {label}</div>
          <div className="mps-page__filter-fields">
            <label className="mps-page__filter-label" htmlFor={operatorId}>
              Operador
            </label>
            <select
              id={operatorId}
              className="mps-page__filter-operator"
              value={draftOperator}
              onChange={(event) => setDraftOperator(event.target.value as FilterOperator)}
            >
              {FILTER_OPTIONS[columnType].map((option) => (
                <option key={option.value} value={option.value}>
                  {option.label}
                </option>
              ))}
            </select>

            <label className="mps-page__filter-label" htmlFor={valueId}>
              Valor
            </label>
            <input
              id={valueId}
              type={inputType}
              className="mps-page__filter-value"
              value={draftValue}
              onChange={(event) => setDraftValue(event.target.value)}
              onKeyDown={(event) => {
                if (event.key === 'Enter') {
                  event.preventDefault();
                  handleApply();
                }
              }}
              {...(columnType === 'numeric' ? { step: 'any' } : {})}
            />
            {columnType === 'text' && (suggestions?.length ? (
              <div className="mps-page__filter-suggestions">
                {suggestions.slice(0, 10).map((s) => {
                  const checked = draftSelectedValues.has(s);
                  return (
                    <label key={s} className="mps-page__filter-suggestion-item">
                      <input
                        type="checkbox"
                        checked={checked}
                        onChange={(e) => {
                          const next = new Set(draftSelectedValues);
                          if (e.target.checked) next.add(s); else next.delete(s);
                          setDraftSelectedValues(next);
                        }}
                      />
                      <span title={s}>{s}</span>
                    </label>
                  );
                })}
              </div>
            ) : null)}
          </div>
          <div className="mps-page__filter-actions">
            <button type="button" className="mps-page__filter-action mps-page__filter-action--clear" onClick={handleClear}>
              Limpar
            </button>
            <button type="button" className="mps-page__filter-action mps-page__filter-action--apply" onClick={handleApply}>
              Aplicar
            </button>
          </div>
        </div>
      )}
    </div>
  );
};

const getStatus = (item: MpsApiItem): { label: string; color: string; ok: boolean } => {
  const estoqueFinal = item?.EstoqueFinal ?? 0;
  const estoqueMinimo = item?.EstoqueMinimo ?? 0;
  const estoqueAlvo = item?.EstoqueAlvo ?? Number.POSITIVE_INFINITY;
  if (estoqueFinal < 0) return { label: 'Ruptura', color: '#dc2626', ok: false };
  if (estoqueFinal < estoqueMinimo) return { label: 'Abaixo Mín.', color: '#b45309', ok: false };
  if (estoqueFinal > estoqueAlvo) return { label: 'Excesso', color: '#2563eb', ok: false };
  return { label: 'OK', color: '#16a34a', ok: true };
};

const readField = (obj: MpsApiItem, key: Exclude<ColumnKey, 'status'>) => obj[key];

const Mps: React.FC<MpsProps> = () => {
  const http = useHttpClient();
  const httpGet = http.get;

  const { showToast } = useToastification();
  const showToastRef = React.useRef(showToast);
  React.useEffect(() => {
    showToastRef.current = showToast;
  }, [showToast]);

  const [isLoading, setIsLoading] = React.useState<boolean>(false);
  const [mpsData, setMpsData] = React.useState<MpsApiItem[]>([]);
  const [scenarios, setScenarios] = React.useState<string[]>([]);
  const [selectedScenario, setSelectedScenario] = React.useState<string>('');
  const [currentPage, setCurrentPage] = React.useState<number>(1);
  const [itemsPerPage, setItemsPerPage] = React.useState<typeof ITEMS_PER_PAGE_OPTIONS[number]>(ITEMS_PER_PAGE_OPTIONS[0]);
  const [filters, setFilters] = React.useState<Partial<Record<ColumnKey, ColumnFilter>>>({});

  const handleClearAllFilters = React.useCallback(() => {
    setFilters({});
    setCurrentPage(1);
  }, []);

  const hasActiveFilters = React.useMemo(() => {
    const values = Object.values(filters);
    for (let i = 0; i < values.length; i++) {
      const f = values[i];
      if (!f) continue;
      const hasText = Boolean(f.value?.trim());
      const hasSelections = (f.selectedValues?.length ?? 0) > 0;
      if (hasText || hasSelections) return true;
    }
    return false;
  }, [filters]);
  const [columnWidths, setColumnWidths] = React.useState<Partial<Record<ColumnKey, number>>>({});
  const [autoColumnWidths, setAutoColumnWidths] = React.useState<Partial<Record<ColumnKey, number>>>({});
  const [resizeTick, setResizeTick] = React.useState<number>(0);
  const [sortConfig, setSortConfig] = React.useState<SortConfig>(null);
  const [visibleColumns, setVisibleColumns] = React.useState<ColumnKey[]>(tableColumns);
  const [isColumnsMenuOpen, setIsColumnsMenuOpen] = React.useState<boolean>(false);
  const columnsMenuRef = React.useRef<HTMLDivElement>(null);
  const tableWrapperRef = React.useRef<HTMLDivElement>(null);

  const [isRunOpen, setIsRunOpen] = React.useState<boolean>(false);
  const [formState, setFormState] = React.useState<{
    cenario: string;
    data_inicio: string;
    horizonte: number;
    granularidade: GranularidadeValue;
    incluirsoforecast: boolean;
    infinito: boolean;
  }>({
    cenario: '',
    data_inicio: '',
    horizonte: 8,
    granularidade: 'diario',
    incluirsoforecast: false,
    infinito: false,
  });

  const fetchAllPages = React.useCallback(async () => {
    try {
      setIsLoading(true);
      const res = await httpGet<{ items: MpsApiItem[] }>(BASE_MPS_URL);
      const rawItems = (res?.data as any)?.items ?? [];
      const items: MpsApiItem[] = (rawItems as MpsApiItem[]).map((i) => ({
        ...i,
        Descricao: String((i as any).Descricao ?? ''),
      }));
      setMpsData(items);
      const scen = Array.from(new Set(items.map((i) => i.cenario))).filter(Boolean) as string[];
      setScenarios(scen);
      setSelectedScenario((prev) => (prev && scen.includes(prev) ? prev : scen[0] ?? ''));
      setCurrentPage(1);
    } catch {
      showToastRef.current?.({ variant: 'error', title: 'Erro ao carregar MPS', description: 'Não foi possível carregar os dados do MPS.' });
    } finally {
      setIsLoading(false);
    }
  }, [httpGet]);

  React.useEffect(() => { void fetchAllPages(); }, [fetchAllPages]);

  const scenarioOptions: DropdownOption[] = React.useMemo(() => scenarios.map((s, idx) => ({ id: idx + 1, text: s })), [scenarios]);
  const selectedScenarioOption = React.useMemo<DropdownOption | null>(() => {
    const index = scenarios.findIndex((s) => s === selectedScenario);
    return index < 0 ? null : { id: index + 1, text: selectedScenario };
  }, [scenarios, selectedScenario]);

  const granularidadeOptions = React.useMemo<DropdownOption[]>(
    () => (Object.entries(GRANULARIDADE_LABELS) as Array<[GranularidadeValue, string]>).map(([value, label]) => ({ id: value, text: label })),
    [],
  );

  const selectedGranularidadeOption = React.useMemo<DropdownOption | null>(
    () => granularidadeOptions.find((opt) => opt.id === formState.granularidade) ?? granularidadeOptions[0] ?? null,
    [granularidadeOptions, formState.granularidade],
  );

  const todayPlaceholder = React.useMemo(() => format(new Date(), 'dd/MM/yyyy'), []);

  const handleSelectScenario = (opt: DropdownOption | null) => {
    const text = opt?.text ?? '';
    setSelectedScenario(text);
    setCurrentPage(1);
  };

  React.useEffect(() => {
    if (isRunOpen) {
      const todayIso = format(new Date(), 'yyyy-MM-dd');
      setFormState({
        cenario: '',
        data_inicio: todayIso,
        horizonte: 12,
        granularidade: 'mensal',
        incluirsoforecast: false,
        infinito: false,
      });
    }
  }, [isRunOpen]);

  const processedMpsData = React.useMemo(() => {
    const base = selectedScenario ? mpsData.filter((i) => i.cenario === selectedScenario) : mpsData.slice();
    const filtered = base.filter((item) => {
      for (const k of Object.keys(filters) as ColumnKey[]) {
        const filter = filters[k];
        if (!filter) continue;
        if (!evaluateFilter(item, k, filter)) return false;
      }
      return true;
    });

    if (sortConfig && sortConfig.key) {
      const { key, direction } = sortConfig;
      const dir = direction === 'ascending' ? 1 : -1;
      filtered.sort((a, b) => {
        if (key === 'status') return getStatus(a).label.localeCompare(getStatus(b).label) * dir;
        if (isDateKey(key)) return (Date.parse(String(readField(a, key))) - Date.parse(String(readField(b, key)))) * dir;
        if (isNumericKey(key)) return (Number(readField(a, key)) - Number(readField(b, key))) * dir;
        return String(readField(a, key as Exclude<ColumnKey, 'status'>) ?? '').toLowerCase().localeCompare(
          String(readField(b, key as Exclude<ColumnKey, 'status'>) ?? '').toLowerCase(),
        ) * dir;
      });
    }
    return filtered;
  }, [mpsData, selectedScenario, filters, sortConfig]);

  const totalPages = Math.max(1, Math.ceil(processedMpsData.length / itemsPerPage));
  const paginatedData = React.useMemo(() => {
    const start = (currentPage - 1) * itemsPerPage;
    return processedMpsData.slice(start, start + itemsPerPage);
  }, [processedMpsData, currentPage, itemsPerPage]);

  const totalItems = processedMpsData.length;
  const rangeStart = totalItems === 0 ? 0 : (currentPage - 1) * itemsPerPage + 1;
  const rangeEnd = totalItems === 0 ? 0 : Math.min(rangeStart + paginatedData.length - 1, totalItems);

  const requestSort = (key: ColumnKey) => {
    setSortConfig((prev) => {
      if (!prev || prev.key !== key) return { key, direction: 'ascending' };
      if (prev.direction === 'ascending') return { key, direction: 'descending' };
      return null;
    });
    setCurrentPage(1);
  };

  const handleFilterApply = React.useCallback((key: ColumnKey, next: ColumnFilter | null) => {
    setFilters((prev) => {
      const updated = { ...prev };
      const hasText = Boolean(next?.value?.trim());
      const hasSelections = (next?.selectedValues?.length ?? 0) > 0;
      if (!next || (!hasText && !hasSelections)) {
        delete updated[key];
        return updated;
      }
      updated[key] = next as ColumnFilter;
      return updated;
    });
    setCurrentPage(1);
  }, []);

  const handleColumnResizeStart = React.useCallback((key: ColumnKey, event: React.MouseEvent<HTMLDivElement>) => {
    if (event.button !== 0) return;
    event.preventDefault();
    event.stopPropagation();
    const thElement = event.currentTarget.parentElement as HTMLTableCellElement | null;
    if (!thElement) return;
    const startX = event.clientX;
    const startWidth = thElement.getBoundingClientRect().width;

    const handleMouseMove = (moveEvent: MouseEvent) => {
      const delta = moveEvent.clientX - startX;
      const nextWidth = Math.max(80, Math.round(startWidth + delta));
      setColumnWidths((prev) => ({ ...prev, [key]: nextWidth }));
    };

    const handleMouseUp = () => {
      document.removeEventListener('mousemove', handleMouseMove);
      document.removeEventListener('mouseup', handleMouseUp);
    };

    document.addEventListener('mousemove', handleMouseMove);
    document.addEventListener('mouseup', handleMouseUp);
  }, []);

  const activeColumns = React.useMemo(() => tableColumns.filter((key) => visibleColumns.includes(key)), [visibleColumns]);

  const handleToggleColumn = React.useCallback((key: ColumnKey) => {
    setVisibleColumns((prev) => {
      const isActive = prev.includes(key);
      if (isActive) {
        if (prev.length <= 1) return prev;
        const next = prev.filter((col) => col !== key);
        setFilters((curr) => {
          if (!curr || !curr[key]) return curr;
          const clone = { ...curr };
          delete clone[key];
          return clone;
        });
        setSortConfig((curr) => (curr?.key === key ? null : curr));
        return next;
      }
      const nextSet = new Set([...prev, key]);
      return tableColumns.filter((col) => nextSet.has(col));
    });
  }, []);

  React.useEffect(() => {
    if (!isColumnsMenuOpen) return;
    const handleClickOutside = (event: MouseEvent) => {
      if (columnsMenuRef.current && !columnsMenuRef.current.contains(event.target as Node)) {
        setIsColumnsMenuOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, [isColumnsMenuOpen]);

  React.useLayoutEffect(() => {
    const el = tableWrapperRef.current;
    if (!el) return;
    const containerWidth = Math.max(0, Math.floor(el.getBoundingClientRect().width));
    if (!containerWidth || activeColumns.length === 0) return;

    const canvas = document.createElement('canvas');
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    const fontSizePx = parseFloat(getComputedStyle(el).fontSize || '12');
    ctx.font = `${fontSizePx}px sans-serif`;

    const measure = (text: string) => Math.ceil(ctx.measureText(text).width);

    const valuesForKey = (key: ColumnKey): string[] => {
      if (key === 'status') return processedMpsData.map((row) => getStatus(row).label);
      return processedMpsData.map((row) => {
        const v = readField(row, key as Exclude<ColumnKey, 'status'>);
        if (v == null) return '';
        if (isDateKey(key)) {
          try { return format(parseISO(String(v)), 'dd/MM/yy'); } catch { return String(v); }
        }
        if (typeof v === 'number') return v.toLocaleString();
        return String(v);
      });
    };

    const MIN_COL = 90;
    const EXTRA_HEAD = 34;
    const PADDING = 20;
    const preferred: Array<{ key: ColumnKey; width: number }> = activeColumns.map((key) => {
      const headW = measure(displayLabels[key]) + EXTRA_HEAD;
      const vals = valuesForKey(key);
      let maxText = '';
      for (let i = 0; i < vals.length; i++) {
        if (vals[i].length > maxText.length) maxText = vals[i];
      }
      const contentW = measure(maxText) + PADDING;
      const w = Math.max(MIN_COL, headW, contentW);
      return { key, width: w };
    });

    let total = preferred.reduce((acc, c) => acc + c.width, 0);
    let result = preferred.map((c) => ({ ...c }));
    if (total > containerWidth) {
      let remainingOver = total - containerWidth;
      while (remainingOver > 0) {
        const shrinkables = result.filter((c) => c.width > MIN_COL);
        if (shrinkables.length === 0) break;
        const per = Math.ceil(remainingOver / shrinkables.length);
        let reduced = 0;
        for (let i = 0; i < result.length; i++) {
          const canReduce = Math.max(0, result[i].width - MIN_COL);
          if (canReduce > 0) {
            const r = Math.min(canReduce, per);
            result[i].width -= r;
            reduced += r;
          }
        }
        remainingOver = Math.max(0, remainingOver - reduced);
        if (reduced === 0) break;
      }
    }

    const next: Partial<Record<ColumnKey, number>> = {};
    for (const c of result) next[c.key] = c.width;
    setAutoColumnWidths(next);
  }, [processedMpsData, activeColumns, resizeTick]);

  React.useEffect(() => {
    const handler = () => setResizeTick((v) => v + 1);
    window.addEventListener('resize', handler);
    return () => window.removeEventListener('resize', handler);
  }, []);

  const handleRunSubmitAsync = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const payload = { ...formState };
      await http.post(`${BASE_MPS_URL}/run`, payload);
      showToastRef.current?.({ variant: 'success', title: 'Execução iniciada', description: 'O MPS foi solicitado com sucesso.' });
    } catch {
      showToastRef.current?.({ variant: 'error', title: 'Falha ao executar MPS', description: 'Tente novamente mais tarde.' });
    } finally {
      setIsRunOpen(false);
      void fetchAllPages();
    }
  };

  // Charts
  const capacityChart = React.useMemo(() => {
    const base = selectedScenario ? mpsData.filter((i) => i.cenario === selectedScenario) : mpsData.slice();
    const byMonth: Record<string, { label: string; resources: Record<string, number> }> = {};
    const resourcesSet = new Set<string>();
    base.forEach((i) => {
      const d = parseISO(i.Data);
      const key = format(d, 'yyyy-MM');
      if (!byMonth[key]) byMonth[key] = { label: format(d, 'MM/yy'), resources: {} };
      const res = i.recurso ?? 'R';
      resourcesSet.add(res);
      byMonth[key].resources[res] = (byMonth[key].resources[res] ?? 0) + (i.capacidade || 0);
    });
    const defaultResources = ['R1', 'R2', 'R3'];
    const resources = resourcesSet.size ? Array.from(resourcesSet) : defaultResources;
    const sanitize = (s: string) => String(s).replace(/[^a-zA-Z0-9_]/g, '_');

    const months: Array<{ key: string; label: string }> = [];
    const start = new Date();
    start.setDate(1);
    start.setHours(0, 0, 0, 0);
    start.setMonth(start.getMonth() - 11);
    for (let i = 0; i < 12; i++) {
      const d = new Date(start);
      d.setMonth(start.getMonth() + i);
      const key = format(d, 'yyyy-MM');
      const label = format(d, 'MM/yy');
      months.push({ key, label });
    }

    const data = months.map(({ key, label }, mi) => {
      const r = byMonth[key];
      const out: Record<string, number | string> = { date: label };
      let used = 0;
      resources.forEach((res, ri) => {
        const fromBase = r?.resources?.[res] ?? 0;
        const mockVal = Math.max(0, 40 + mi * 6 + ri * 12 + ((mi + ri) % 5) * 4);
        const usedRes = Math.round(((fromBase || mockVal) as number) * 100) / 100;
        out[`res_${sanitize(res)}`] = usedRes;
        used += usedRes;
      });
      out.used = Math.round(used * 100) / 100;
      const capTotal = 400;
      out.capacity = capTotal;
      return out;
    });

    return { data, resources };
  }, [mpsData, selectedScenario]);

  const inventoryChart = React.useMemo(() => {
    const base = selectedScenario ? mpsData.filter((i) => i.cenario === selectedScenario) : mpsData;
    const byDate: Record<string, { date: string; EstoqueFinal: number; EstoqueMinimo: number; EstoqueAlvo: number; Demanda: number }> = {};
    base.forEach((i) => {
      const k = format(parseISO(i.Data), 'yyyy-MM-dd');
      if (!byDate[k]) byDate[k] = { date: format(parseISO(i.Data), 'dd/MM'), EstoqueFinal: 0, EstoqueMinimo: 0, EstoqueAlvo: 0, Demanda: 0 };
      byDate[k].EstoqueFinal += i.EstoqueFinal;
      byDate[k].EstoqueMinimo += i.EstoqueMinimo;
      byDate[k].EstoqueAlvo += i.EstoqueAlvo;
      byDate[k].Demanda += i.Demanda;
    });
    return Object.entries(byDate)
      .sort(([a], [b]) => Date.parse(a) - Date.parse(b))
      .map(([, v]) => v);
  }, [mpsData, selectedScenario]);

  const rupturasCount = React.useMemo(() => processedMpsData.filter((i) => getStatus(i).label === 'Ruptura').length, [processedMpsData]);

  return (
    <div className={MASK_MPS ? 'mps-page mps-page--masked' : 'mps-page'}>
      <div className="mps-page__container">
        <div className="mps-page__header">
          <div className="mps-page__title">Plano Mestre (MPS)</div>
          <div className="mps-page__actions">
            <div className="mps-page__scenario">
              <DropdownSelect
                placeholder="Cenário"
                options={scenarioOptions}
                selectedOption={selectedScenarioOption}
                onSelect={handleSelectScenario}
                state={{ error: false, feedback: '' }}
              />
            </div>
            <Button
              label="Gerar MPS"
              scheme="square"
              variant="contained"
              color="default"
              size="md"
              onClick={() => {
                setFormState((prev) => ({ ...prev, cenario: selectedScenario }));
                setIsColumnsMenuOpen(false);
                setIsRunOpen(true);
              }}
            />
          </div>
        </div>

        <div className="mps-page__metrics">
          <div className="mps-page__metric-card">
            <div className="mps-page__metric-label" style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
              Aderência ao Plano <Target size={14} />
            </div>
            <div className="mps-page__metric-value">98.6%</div>
            <div style={{ fontSize: 12, color: 'var(--color-neutral-500)' }}>Planejado vs. Executado</div>
          </div>
          <div className="mps-page__metric-card">
            <div className="mps-page__metric-label" style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
              Utilização Capacidade <Factory size={14} />
            </div>
            <div className="mps-page__metric-value">95.2%</div>
            <div style={{ fontSize: 12, color: 'var(--color-neutral-500)' }}>Média das últimas 4 semanas</div>
          </div>
          <div className="mps-page__metric-card">
            <div className="mps-page__metric-label" style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
              Nível de Serviço <Truck size={14} />
            </div>
            <div className="mps-page__metric-value">99.1%</div>
            <div style={{ fontSize: 12, color: 'var(--color-neutral-500)' }}>Atendimento de pedidos no prazo</div>
          </div>
          <div className="mps-page__metric-card">
            <div className="mps-page__metric-label" style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
              Rupturas Planejadas <AlertTriangle size={14} />
            </div>
            <div className="mps-page__metric-value" style={{ color: '#dc2626' }}>{rupturasCount} Itens</div>
            <div style={{ fontSize: 12, color: 'var(--color-neutral-500)' }}>Itens com potencial de ruptura</div>
          </div>
        </div>

        <div className="mps-page__grid">
          <div className="mps-page__card">
            <div className="mps-page__card-header">Capacidade (Horas)</div>
            <div className="mps-page__card-body">
              <div style={{ width: '100%', height: 280 }}>
                <ResponsiveContainer>
                  <ComposedChart data={capacityChart.data}>
                    <CartesianGrid vertical={false} stroke="#f5f5f5" />
                    <XAxis dataKey="date" tickLine={false} axisLine={false} tickMargin={8} />
                    <YAxis tickLine={false} axisLine={false} tickMargin={8} />
                    <Tooltip content={(props) => {
                      if (!props || !props.payload) return null;
                      const p = props.payload[0]?.payload ?? {};
                      const usedValTot = typeof p.used === 'number' ? p.used : Number(p.used) || 0;
                      const capTot = typeof p.capacity === 'number' ? p.capacity : Number(p.capacity) || 0;
                      return (
                        <div style={{ background: '#fff', padding: 8, border: '1px solid #eee', minWidth: 200 }}>
                          <div style={{ fontWeight: 600 }}>{p.date}</div>
                          <div style={{ marginTop: 4 }}>Capacidade total (fábrica): <strong>{capTot.toFixed(2)}</strong></div>
                          <div style={{ marginTop: 6 }}>Capacidade utilizada (total): <strong>{usedValTot.toFixed(2)}</strong></div>
                          <div style={{ marginTop: 8, fontWeight: 600 }}>Por Recurso</div>
                          {capacityChart.resources?.map((res: string, idx: number) => {
                            const sanitized = sanitizeKey(res);
                            const usedKey = `res_${sanitized}`;
                            const usedR = Number(p[usedKey]) || 0;
                            const color = RESOURCE_COLORS[idx % RESOURCE_COLORS.length];
                            return (
                              <div key={res} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8 }}>
                                <div style={{ display: 'inline-flex', alignItems: 'center', gap: 8 }}>
                                  <span style={{ width: 10, height: 10, background: color, display: 'inline-block', borderRadius: 2 }} />
                                  <span style={{ color: '#374151' }}>{res}</span>
                                </div>
                                <div style={{ color: '#111', fontVariantNumeric: 'tabular-nums' }}>{usedR.toFixed(2)}</div>
                              </div>
                            );
                          })}
                        </div>
                      );
                    }} />
                    <Area dataKey="capacity" type="monotone" fill="#e0f2fe" stroke="#0ea5e9" strokeDasharray="3 3" />
                    {capacityChart.resources?.map((res: string, idx: number) => (
                      <Bar key={`res-${res}`} dataKey={`res_${sanitizeKey(res)}`} stackId="a" fill={RESOURCE_COLORS[idx % RESOURCE_COLORS.length]} radius={0} />
                    ))}
                    <Line dataKey="used" type="monotone" stroke="#b96a10ff" strokeWidth={2} dot={true} />
                  </ComposedChart>
                </ResponsiveContainer>
              </div>
            </div>
          </div>

          <div className="mps-page__card">
            <div className="mps-page__card-header">Estoque (Unidades)</div>
            <div className="mps-page__card-body">
              <div style={{ width: '100%', height: 280 }}>
                <ResponsiveContainer>
                  <ComposedChart data={inventoryChart}>
                    <CartesianGrid vertical={false} stroke="#f5f5f5" />
                    <XAxis dataKey="date" tickLine={false} axisLine={false} tickMargin={8} />
                    <YAxis tickLine={false} axisLine={false} tickMargin={8} />
                    <Tooltip />
                    <Legend />
                    <Area dataKey="EstoqueMinimo" type="monotone" fill="#fecaca" stroke="#ef4444" stackId="a" />
                    <Area dataKey="EstoqueAlvo" type="monotone" fill="#bfdbfe" stroke="#60a5fa" stackId="a" />
                    <Bar dataKey="Demanda" fill="#f59e0b" radius={2} />
                    <Line dataKey="EstoqueFinal" type="monotone" stroke="#fdba74" strokeDasharray="3 3" dot />
                  </ComposedChart>
                </ResponsiveContainer>
              </div>
            </div>
          </div>
        </div>

        <div className="mps-page__card">
          <div className="mps-page__card-header">
            <div className="mps-page__card-header-info">
              <div>Plano de Produção Detalhado</div>
              <div style={{ fontWeight: 400, fontSize: 12, color: 'var(--color-neutral-500)' }}>Visão detalhada do plano mestre de produção por item.</div>
            </div>
            <div className="mps-page__card-header-actions" ref={columnsMenuRef}>
              <button
                type="button"
                className={isColumnsMenuOpen ? 'mps-page__columns-button mps-page__columns-button--active' : 'mps-page__columns-button'}
                onClick={() => setIsColumnsMenuOpen((prev) => !prev)}
              >
                <Columns size={14} />
                <span>Colunas</span>
              </button>
              <button
                type="button"
                className={hasActiveFilters ? 'mps-page__filter-button mps-page__filter-button--active' : 'mps-page__filter-button'}
                onClick={handleClearAllFilters}
                disabled={!hasActiveFilters}
                aria-label="Limpar filtros"
              >
                <FilterX size={14} />
              </button>
              {isColumnsMenuOpen && (
                <div className="mps-page__columns-popover">
                  <div className="mps-page__columns-title">Campos da tabela</div>
                  <div className="mps-page__columns-list">
                    {tableColumns.map((key) => {
                      const isChecked = visibleColumns.includes(key);
                      const disableUncheck = visibleColumns.length <= 1 && isChecked;
                      return (
                        <label key={key} className="mps-page__columns-item">
                          <input
                            type="checkbox"
                            checked={isChecked}
                            disabled={disableUncheck}
                            onChange={() => handleToggleColumn(key)}
                          />
                          <span>{displayLabels[key]}</span>
                        </label>
                      );
                    })}
                  </div>
                  <div className="mps-page__columns-actions">
                    <button
                      type="button"
                      className="mps-page__columns-action"
                      onClick={() => {
                        setVisibleColumns(tableColumns);
                        setIsColumnsMenuOpen(false);
                      }}
                    >
                      Mostrar todos
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>
          <div className="mps-page__card-body mps-page__card-body--no-padding">
            <div className="mps-page__table-wrapper" ref={tableWrapperRef}>
              <table className="mps-page__table">
                <thead>
                  <tr>
                    {activeColumns.map((key, index) => {
                      const isSorted = sortConfig?.key === key;
                      const dir = sortConfig?.direction;
                      const isLeftAligned = index === 0;
                      const computedWidth = columnWidths[key] ?? autoColumnWidths[key];
                      const widthStyle = computedWidth ? { width: computedWidth, minWidth: computedWidth } : undefined;
                      return (
                        <th key={key} style={widthStyle}>
                          <div className={isLeftAligned ? 'mps-page__th-actions mps-page__th-actions--left' : 'mps-page__th-actions'}>
                            <button type="button" className="mps-page__sort-button" onClick={() => requestSort(key)}>
                              <span>{displayLabels[key]}</span>
                              {isSorted ? (dir === 'ascending' ? <ArrowUp size={14} /> : <ArrowDown size={14} />) : <ArrowUpDown size={14} />}
                            </button>
                            <FilterMenu
                              columnKey={key}
                              label={displayLabels[key]}
                              columnType={getColumnType(key)}
                              filter={filters[key]}
                              onApply={handleFilterApply}
                              anchorLeft={index === 0}
                              suggestions={(function () {
                                if (key === 'status') {
                                  const set = new Set<string>();
                                  processedMpsData.forEach((row) => set.add(getStatus(row).label));
                                  return Array.from(set);
                                }
                                const colType = getColumnType(key);
                                if (colType !== 'text') return undefined;
                                const set = new Set<string>();
                                processedMpsData.forEach((row) => {
                                  const v = readField(row, key as Exclude<ColumnKey, 'status'>);
                                  if (v != null && String(v).trim()) set.add(String(v).trim());
                                });
                                return Array.from(set);
                              })()}
                            />
                          </div>
                          <div
                            className="mps-page__col-resizer"
                            role="presentation"
                            onMouseDown={(event) => handleColumnResizeStart(key, event)}
                          />
                        </th>
                      );
                    })}
                  </tr>
                </thead>
                <tbody>
                  {isLoading ? (
                    <tr>
                      <td colSpan={activeColumns.length} style={{ textAlign: 'center', padding: 20 }}>Carregando...</td>
                    </tr>
                  ) : paginatedData.length ? (
                    paginatedData.map((row) => {
                      const status = getStatus(row);
                      const baseRowClass = 'mps-page__row';
                      let rowClassName = baseRowClass;
                      if (status.label === 'Ruptura') rowClassName = `${baseRowClass} mps-page__row--ruptura`;
                      else if (status.label === 'Excesso') rowClassName = `${baseRowClass} mps-page__row--excesso`;
                      else if (status.label === 'Abaixo Mín.') rowClassName = `${baseRowClass} mps-page__row--abaixo`;
                      return (
                        <tr key={`${row.IdMPS}-${row.Data}`} className={rowClassName}>
                          {activeColumns.map((key) => {
                            const computedWidth = columnWidths[key] ?? autoColumnWidths[key];
                            const widthStyle = computedWidth ? { width: computedWidth, minWidth: computedWidth } : undefined;
                            if (key === 'status') {
                              return (
                                <td key={key} style={widthStyle}>
                                  <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6, color: status.color }}>
                                    {status.ok ? <CheckCircle size={14} /> : <AlertTriangle size={14} />}
                                    {status.label}
                                  </span>
                                </td>
                              );
                            }
                            let content: React.ReactNode;
                            if (isDateKey(key)) {
                              try { content = format(parseISO(String(readField(row, key))), 'dd/MM/yy'); } catch { content = String(readField(row, key) ?? ''); }
                            } else {
                              content = readField(row, key);
                            }
                            if (typeof content === 'number') content = content.toLocaleString();
                            const cellClass = key === 'ProducaoPlanejada' ? 'mps-page__cell--mps' : undefined;
                            return <td key={key} className={cellClass} style={widthStyle}>{content}</td>;
                          })}
                        </tr>
                      );
                    })
                  ) : (
                    <tr>
                      <td colSpan={activeColumns.length} style={{ textAlign: 'center', padding: 20 }}>Nenhum dado encontrado.</td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>

            <div className="mps-page__pagination">
              <Button
                label="Anterior"
                scheme="square"
                variant="outline"
                color="default"
                size="md"
                onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
                disabled={currentPage <= 1}
              />
              <div className="mps-page__pagination-info">
                <span>Exibindo {rangeStart}–{rangeEnd} de {totalItems}</span>
                <span>Página {currentPage} de {totalPages}</span>
                <label className="mps-page__page-size">
                  Itens por página:
                  <select
                    value={itemsPerPage}
                    onChange={(event) => {
                      const value = Number(event.target.value) as typeof ITEMS_PER_PAGE_OPTIONS[number];
                      setItemsPerPage(value);
                      setCurrentPage(1);
                    }}
                  >
                    {ITEMS_PER_PAGE_OPTIONS.map((option) => (
                      <option key={option} value={option}>
                        {option}
                      </option>
                    ))}
                  </select>
                </label>
              </div>
              <Button
                label="Próximo"
                scheme="square"
                variant="outline"
                color="default"
                size="md"
                onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
                disabled={currentPage >= totalPages}
              />
            </div>
          </div>
        </div>
      </div>

      <Drawer
        open={isRunOpen}
        onClose={() => setIsRunOpen(false)}
        title="Parâmetros de Execução do MPS"
        iconName="close"
        overlay
        width="407"
        footerContent={
          <div className="mps-page__run-footer">
            <Button label="Cancelar" scheme="square" variant="outline" color="default" size="md" onClick={() => setIsRunOpen(false)} />
            <Button
              label="Executar"
              scheme="square"
              variant="contained"
              color="default"
              size="md"
              onClick={() => {
                const form = document.getElementById('run-mps-form') as HTMLFormElement | null;
                form?.requestSubmit();
              }}
            />
          </div>
        }
      >
        <div className="mps-page__run-drawer">
          <div className="mps-page__run-desc">Configure os parâmetros para gerar o Plano Mestre de Produção.</div>
          <form id="run-mps-form" className="mps-page__run-form" onSubmit={handleRunSubmitAsync}>
            <Input
              label="Nome do Cenário"
              type="text"              
              onChange={(e) => setFormState((p) => ({ ...p, cenario: e.target.value }))}
              placeholder="Ex: Simulação Otimista"
              state={{ error: false, feedback: '' }}
            />
            <div className="mps-page__run-row">
              <Input
                label="Data de Início"
                type="date"
                value={formState.data_inicio}
                onChange={(e) => setFormState((p) => ({ ...p, data_inicio: e.target.value }))}
                placeholder={todayPlaceholder}
                state={{ error: false, feedback: '' }}
              />
              <Input
                label="Horizonte (períodos)"
                type="number"
                value={String(formState.horizonte)}
                onChange={(e) => setFormState((p) => ({ ...p, horizonte: Number(e.target.value || 0) }))}
                placeholder="30"
                state={{ error: false, feedback: '' }}
                nativeInputProps={{ min: 0 }}
              />
            </div>
            <DropdownSelect
              label="Granularidade"
              placeholder="Selecione..."
              options={granularidadeOptions}
              selectedOption={selectedGranularidadeOption}
              onSelect={(opt) => {
                const value = opt?.id as GranularidadeValue | undefined;
                setFormState((p) => ({ ...p, granularidade: value ?? 'diario' }));
              }}
              state={{ error: false, feedback: '' }}
            />
            <div className="mps-page__run-switches">
              <Switch
                label="Usar apenas Previsão de Vendas"
                name="incluirsoforecast"
                size="md"
                checked={formState.incluirsoforecast}
                onChange={(e) => setFormState((p) => ({ ...p, incluirsoforecast: e.currentTarget.checked }))}
              />
              <Switch
                label="Planejamento Infinito"
                name="infinito"
                size="md"
                checked={formState.infinito}
                onChange={(e) => setFormState((p) => ({ ...p, infinito: e.currentTarget.checked }))}
              />
            </div>
          </form>
        </div>
      </Drawer>
    </div>
  );
};

export default Mps;
