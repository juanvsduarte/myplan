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
import { AlertTriangle, CheckCircle, ArrowUp, ArrowDown, ArrowUpDown, Filter } from 'lucide-react';

import { Button } from '@/components/Button';
import DropdownSelect from '@/components/Select/main';
import type { DropdownOption } from '@/components/Select';
import { Input } from '@/components/Input';
import { Switch } from '@/components/Switch';
import { Modal } from '@/components/Modal';
import { useHttpClient } from '@/hooks/HttpClient/useHttpClient';
import { useToastification } from '@/components/Toastification';
import { format, parseISO } from 'date-fns';

import type { MpsProps, MpsApiItem, SortDirection } from './types';

import './styles.scss';

const BASE_MPS_URL = '/api/mps';
const ITEMS_PER_PAGE = 10;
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

type FilterOp = 'eq' | 'gte' | 'lte' | 'gt' | 'lt' | 'contains';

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

const isNumericKey = (key: ColumnKey): key is keyof MpsApiItem =>
  (numericKeys as Array<ColumnKey>).includes(key);

const isDateKey = (key: ColumnKey): key is keyof MpsApiItem =>
  (dateKeys as Array<ColumnKey>).includes(key);

const readField = (obj: MpsApiItem, key: Exclude<ColumnKey, 'status'>) => obj[key];

const displayLabels: Record<ColumnKey, string> = {
  IdMPS: 'Id',
  Item: 'Item',
  Data: 'Data',
  Demanda: 'Demanda',
  EstoqueInicial: 'Est. Inicial',
  NecessidadeLiquida: 'Nec. Líquida',
  ProducaoPlanejada: 'Prod. Plan.',
  DataInicioProducao: 'Início Prod.',
  EstoqueFinal: 'Est. Final',
  EstoqueMinimo: 'Est. Mínimo',
  EstoqueAlvo: 'Est. Alvo',
  Forecast: 'Forecast',
  Faturamento: 'Faturamento',
  Carteira: 'Carteira',
  capacidade: 'Capacidade',
  recurso: 'Recurso',
  AccountId: 'Account',
  SiteId: 'Site',
  cenario: 'Cenário',
  status: 'Status',
};

const DEFAULT_COL_WIDTHS: Record<ColumnKey, number> = {
  IdMPS: 140,
  Item: 140,
  Data: 120,
  Demanda: 120,
  EstoqueInicial: 140,
  NecessidadeLiquida: 140,
  ProducaoPlanejada: 150,
  DataInicioProducao: 140,
  EstoqueFinal: 140,
  EstoqueMinimo: 140,
  EstoqueAlvo: 140,
  Forecast: 120,
  Faturamento: 140,
  Carteira: 120,
  capacidade: 130,
  recurso: 120,
  AccountId: 120,
  SiteId: 120,
  cenario: 130,
  status: 120,
};

const MIN_COL_W = 80;
const MAX_COL_W = 320;

const headerColumns: ColumnKey[] = [
  'Item',
  'Data',
  'Demanda',
  'EstoqueInicial',
  'ProducaoPlanejada',
  'EstoqueFinal',
  'EstoqueMinimo',
  'EstoqueAlvo',
  'capacidade',
  'recurso',
  'status',
];

const getStatus = (item: MpsApiItem): { label: string; color: string; icon: 'ok' | 'warn' } => {
  const belowMin = (item?.EstoqueFinal ?? 0) < (item?.EstoqueMinimo ?? 0);
  if (belowMin) return { label: 'Abaixo do mínimo', color: '#b91c1c', icon: 'warn' };
  return { label: 'OK', color: '#16a34a', icon: 'ok' };
};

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

  const [filters, setFilters] = React.useState<Partial<Record<ColumnKey, string>>>({});
  const [filterOps, setFilterOps] = React.useState<
    Partial<Record<ColumnKey, FilterOp>>
  >({});
  const [openFilterKey, setOpenFilterKey] = React.useState<ColumnKey | null>(null);

  const [colWidths, setColWidths] = React.useState<Record<ColumnKey, number>>({
    ...DEFAULT_COL_WIDTHS,
  });
  const [resizingKey, setResizingKey] = React.useState<ColumnKey | null>(null);

  const [sortConfig, setSortConfig] = React.useState<SortConfig>(null);

  const [isRunOpen, setIsRunOpen] = React.useState<boolean>(false);
  const [formState, setFormState] = React.useState<{
    cenario: string;
    data_inicio: string; // yyyy-MM
    horizonte: number;
    granularidade: 'diario' | 'semanal' | 'mensal';
    incluirsoforecast: boolean;
    infinito: boolean;
  }>({
    cenario: '',
    data_inicio: '',
    horizonte: 3,
    granularidade: 'mensal',
    incluirsoforecast: true,
    infinito: false,
  });

  const fetchAllPages = React.useCallback(async () => {
    try {
      setIsLoading(true);
      const all: MpsApiItem[] = [];
      let page = 1;
      // Fetch while there are items
      // Limit defensively to avoid infinite loops in case of broken mocks
      const HARD_LIMIT = 50;
      // eslint-disable-next-line no-constant-condition
      while (true && page <= HARD_LIMIT) {
        // GET /api/mps?page=..&pageSize=100
        const res = await httpGet<{ items: MpsApiItem[] }>(
          `${BASE_MPS_URL}?page=${page}&pageSize=100`,
        );
        const items = res?.data?.items ?? [];
        if (!items.length) break;
        all.push(...items);
        page += 1;
      }

      setMpsData(all);

      const scen = Array.from(new Set(all.map((i) => i.cenario))).filter(Boolean) as string[];
      setScenarios(scen);
      setSelectedScenario((prev) => (prev && scen.includes(prev) ? prev : scen[0] ?? ''));
      setCurrentPage(1);
    } catch (_err) {
      showToastRef.current?.({
        variant: 'error',
        title: 'Erro ao carregar MPS',
        description: 'Não foi possível carregar os dados do MPS.',
      });
    } finally {
      setIsLoading(false);
    }
  }, [httpGet]);

  React.useEffect(() => {
    void fetchAllPages();
  }, [fetchAllPages]);

  const scenarioOptions: DropdownOption[] = React.useMemo(
    () => scenarios.map((s, idx) => ({ id: idx + 1, text: s })),
    [scenarios],
  );

  const selectedScenarioOption = React.useMemo<DropdownOption | null>(() => {
    const index = scenarios.findIndex((s) => s === selectedScenario);
    if (index < 0) return null;
    return { id: index + 1, text: selectedScenario };
  }, [scenarios, selectedScenario]);

  const handleSelectScenario = (opt: DropdownOption | null) => {
    const text = opt?.text ?? '';
    setSelectedScenario(text);
    setCurrentPage(1);
  };

  const applyFilter = (item: MpsApiItem, key: ColumnKey, value: string, op?: FilterOp): boolean => {
    const v = value?.trim();
    if (!v) return true;

    if (key === 'status') {
      const st = getStatus(item).label.toLowerCase();
      const val = v.toLowerCase();
      return st.includes(val);
    }

    if (isNumericKey(key)) {
      const num = Number(readField(item, key));
      const val = Number(v);
      switch (op) {
        case 'eq':
          return num === val;
        case 'gt':
          return num > val;
        case 'lt':
          return num < val;
        case 'gte':
          return num >= val;
        case 'lte':
          return num <= val;
        default:
          // fallback to contains over stringified number
          return String(num).includes(String(val));
      }
    }

    if (isDateKey(key)) {
      const dateStr = String(readField(item, key));
      const normalized = (() => {
        try {
          return format(parseISO(dateStr), 'yyyy-MM-dd');
        } catch {
          return String(dateStr ?? '');
        }
      })();
      return normalized.toLowerCase().includes(v.toLowerCase());
    }

    const raw = String(readField(item, key as Exclude<ColumnKey, 'status'>) ?? '').toLowerCase();
    return raw.includes(v.toLowerCase());
  };

  const processedMpsData = React.useMemo(() => {
    const base = selectedScenario ? mpsData.filter((i) => i.cenario === selectedScenario) : mpsData.slice();

    // Apply filters
    const filtered = base.filter((item) => {
      for (const k of Object.keys(filters) as ColumnKey[]) {
        const val = filters[k];
        const op = filterOps[k] ?? (isNumericKey(k) ? 'eq' : 'contains');
        if (val && !applyFilter(item, k, val, op)) return false;
      }
      return true;
    });

    // Apply sort
    if (sortConfig && sortConfig.key) {
      const { key, direction } = sortConfig;
      const dir = direction === 'ascending' ? 1 : -1;
      filtered.sort((a, b) => {
        if (key === 'status') {
          const la = getStatus(a).label;
          const lb = getStatus(b).label;
          return la.localeCompare(lb) * dir;
        }

        if (isDateKey(key)) {
          const ta = Date.parse(String(readField(a, key)));
          const tb = Date.parse(String(readField(b, key)));
          return (ta - tb) * dir;
        }

        if (isNumericKey(key)) {
          const na = Number(readField(a, key));
          const nb = Number(readField(b, key));
          return (na - nb) * dir;
        }

        const sa = String(readField(a, key as Exclude<ColumnKey, 'status'>) ?? '').toLowerCase();
        const sb = String(readField(b, key as Exclude<ColumnKey, 'status'>) ?? '').toLowerCase();
        return sa.localeCompare(sb) * dir;
      });
    }

    return filtered;
  }, [mpsData, selectedScenario, filters, filterOps, sortConfig]);

  const totalPages = React.useMemo(() =>
    Math.max(1, Math.ceil(processedMpsData.length / ITEMS_PER_PAGE)),
  [processedMpsData.length]);

  const paginatedData = React.useMemo(() => {
    const start = (currentPage - 1) * ITEMS_PER_PAGE;
    return processedMpsData.slice(start, start + ITEMS_PER_PAGE);
  }, [processedMpsData, currentPage]);

  const requestSort = (key: ColumnKey) => {
    setSortConfig((prev) => {
      if (!prev || prev.key !== key) return { key, direction: 'ascending' };
      if (prev.direction === 'ascending') return { key, direction: 'descending' };
      return null; // remove sort
    });
    setCurrentPage(1);
  };

  const handleFilterChange = (key: ColumnKey, value: string) => {
    setFilters((prev) => ({ ...prev, [key]: value }));
  };

  const handleFilterOpChange = (key: ColumnKey, op: FilterOp) => {
    setFilterOps((prev) => ({ ...prev, [key]: op }));
  };

  React.useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpenFilterKey(null);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  // Column resize handlers
  React.useEffect(() => {
    if (!resizingKey) return;
    const onMove = (e: MouseEvent) => {
      const th = document.querySelector(`th[data-col-key="${resizingKey}"]`) as HTMLElement | null;
      const table = th?.closest('table') as HTMLElement | null;
      if (!th || !table) return;
      const rect = th.getBoundingClientRect();
      const delta = e.clientX - rect.left;
      const bounded = Math.max(MIN_COL_W, Math.min(MAX_COL_W, delta));
      setColWidths((prev) => ({ ...prev, [resizingKey]: bounded }));
    };
    const onUp = () => setResizingKey(null);
    window.addEventListener('mousemove', onMove);
    window.addEventListener('mouseup', onUp, { once: true });
    return () => {
      window.removeEventListener('mousemove', onMove);
      window.removeEventListener('mouseup', onUp);
    };
  }, [resizingKey]);

  const tableHeaders = headerColumns;

  const handleRunSubmitAsync = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const payload = { ...formState, cenario: formState.cenario || selectedScenario };
      await http.post(`${BASE_MPS_URL}/run`, payload);
      showToastRef.current?.({
        variant: 'success',
        title: 'Execução iniciada',
        description: 'O MPS foi solicitado com sucesso.',
      });
    } catch {
      showToastRef.current?.({
        variant: 'error',
        title: 'Falha ao executar MPS',
        description: 'Tente novamente mais tarde.',
      });
    } finally {
      setIsRunOpen(false);
      void fetchAllPages();
    }
  };

  // Build simple chart data for the selected scenario
  const chartData = React.useMemo(
    () =>
      (selectedScenario
        ? mpsData.filter((i) => i.cenario === selectedScenario)
        : mpsData
      )
        .slice(0, 30)
        .map((i) => ({
          date: (() => {
            try {
              return format(parseISO(i.Data), 'MM/dd');
            } catch {
              return i.Data;
            }
          })(),
          Demanda: i.Demanda,
          EstoqueFinal: i.EstoqueFinal,
          ProducaoPlanejada: i.ProducaoPlanejada,
        })),
    [mpsData, selectedScenario],
  );

  return (
    <div className={MASK_MPS ? 'mps-page mps-page--masked' : 'mps-page'}>
      <div className="mps-page__container">
        <div className="mps-page__header">
          <div className="mps-page__title">MPS</div>
          <div className="mps-page__actions">
            <DropdownSelect
              label="Cenário"
              placeholder="Selecione..."
              options={scenarioOptions}
              selectedOption={selectedScenarioOption}
              onSelect={handleSelectScenario}
              state={{ error: false, feedback: '' }}
            />
            <Button
              label="Executar MPS"
              scheme="square"
              variant="contained"
              color="default"
              size="md"
              onClick={() => {
                setFormState((prev) => ({ ...prev, cenario: selectedScenario }));
                setIsRunOpen(true);
              }}
            />
          </div>
        </div>

        <div className="mps-page__grid">
          <div className="mps-page__card">
            <div className="mps-page__card-header">Visão Geral</div>
            <div className="mps-page__card-body">
              <div style={{ width: '100%', height: 260 }}>
                <ResponsiveContainer width="100%" height="100%">
                  <ComposedChart data={chartData} margin={{ left: 10, right: 10, top: 10, bottom: 10 }}>
                    <CartesianGrid stroke="#f5f5f5" />
                    <XAxis dataKey="date" />
                    <YAxis />
                    <Tooltip />
                    <Legend />
                    <Area type="monotone" dataKey="EstoqueFinal" fill="#a7f3d0" stroke="#10b981" />
                    <Bar dataKey="ProducaoPlanejada" barSize={20} fill="#60a5fa" />
                    <Line type="monotone" dataKey="Demanda" stroke="#ef4444" />
                  </ComposedChart>
                </ResponsiveContainer>
              </div>
            </div>
          </div>

          <div className="mps-page__card">
            <div className="mps-page__card-header">Indicadores</div>
            <div className="mps-page__card-body">
              <div className="mps-page__metrics">
                <div className="mps-page__metric-card">
                  <div className="mps-page__metric-label">Itens</div>
                  <div className="mps-page__metric-value">{processedMpsData.length}</div>
                </div>
                <div className="mps-page__metric-card">
                  <div className="mps-page__metric-label">Cenários</div>
                  <div className="mps-page__metric-value">{scenarios.length}</div>
                </div>
                <div className="mps-page__metric-card">
                  <div className="mps-page__metric-label">Página</div>
                  <div className="mps-page__metric-value">
                    {currentPage}/{totalPages}
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>

        <div className="mps-page__card">
          <div className="mps-page__card-header">Detalhamento</div>
          <div className="mps-page__card-body mps-page__card-body--no-padding">
            <div className="mps-page__table-wrapper">
              <table className="mps-page__table">
                <colgroup>
                  {tableHeaders.map((k) => (
                    <col key={k} style={{ width: colWidths[k] }} />
                  ))}
                </colgroup>
                <thead>
                  <tr>
                    {tableHeaders.map((key) => {
                      const isSorted = sortConfig?.key === key;
                      const dir = sortConfig?.direction;
                      const showNumOps = isNumericKey(key);
                      const op = filterOps[key] ?? (showNumOps ? 'eq' : 'contains');
                      const filterValue = filters[key] ?? '';
                      return (
                        <th key={key} data-col-key={key} style={{ position: 'relative' }}>
                          <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                            <button
                              type="button"
                              onClick={() => requestSort(key)}
                              style={{
                                display: 'inline-flex',
                                alignItems: 'center',
                                gap: 6,
                                background: 'transparent',
                                border: 'none',
                                padding: 0,
                                cursor: 'pointer',
                                color: 'inherit',
                              }}
                            >
                              <span>{displayLabels[key]}</span>
                              {isSorted ? (
                                dir === 'ascending' ? (
                                  <ArrowUp size={14} />
                                ) : (
                                  <ArrowDown size={14} />
                                )
                              ) : (
                                <ArrowUpDown size={14} />
                              )}
                            </button>

                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                setOpenFilterKey((prev) => (prev === key ? null : key));
                              }}
                              style={{
                                background: 'transparent',
                                border: 'none',
                                padding: 0,
                                cursor: 'pointer',
                                color: 'inherit',
                              }}
                              aria-label={`Filtrar ${displayLabels[key]}`}
                            >
                              <Filter size={14} />
                            </button>

                            {openFilterKey === key && (
                              <div className="mps-page__filter-popover">
                                {showNumOps && (
                                  <div style={{ marginBottom: 6 }}>
                                    <select
                                      className="mps-page__filter-operator"
                                      value={op}
                                      onChange={(ev) => handleFilterOpChange(key, ev.target.value as FilterOp)}
                                    >
                                      <option value="eq">=</option>
                                      <option value="gt">&gt;</option>
                                      <option value="lt">&lt;</option>
                                      <option value="gte">≥</option>
                                      <option value="lte">≤</option>
                                      <option value="contains">contém</option>
                                    </select>
                                  </div>
                                )}
                                <div style={{ display: 'flex', gap: 6 }}>
                                  <Input
                                    type="text"
                                    value={filterValue}
                                    onChange={(e) => handleFilterChange(key, e.target.value)}
                                    placeholder={`Filtrar ${displayLabels[key]}`}
                                    state={{ error: false, feedback: '' }}
                                  />
                                  <button
                                    className="mps-page__filter-apply"
                                    onClick={() => {
                                      setOpenFilterKey(null);
                                      setCurrentPage(1);
                                    }}
                                  >
                                    OK
                                  </button>
                                </div>
                              </div>
                            )}

                            <div
                              className="mps-page__col-resizer"
                              onMouseDown={() => setResizingKey(key)}
                              role="separator"
                              aria-orientation="vertical"
                              aria-label={`Redimensionar ${displayLabels[key]}`}
                            />
                          </div>
                        </th>
                      );
                    })}
                  </tr>
                </thead>
                <tbody>
                  {isLoading ? (
                    <tr>
                      <td colSpan={tableHeaders.length} style={{ textAlign: 'center', padding: 20 }}>
                        Carregando...
                      </td>
                    </tr>
                  ) : paginatedData.length ? (
                    paginatedData.map((row) => {
                      const status = getStatus(row);
                      return (
                        <tr key={`${row.IdMPS}-${row.Data}`}>
                          {tableHeaders.map((key) => {
                            if (key === 'status') {
                              return (
                                <td key={key}>
                                  <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
                                    {status.icon === 'ok' ? (
                                      <CheckCircle size={14} color={status.color} />
                                    ) : (
                                      <AlertTriangle size={14} color={status.color} />
                                    )}
                                    {status.label}
                                  </span>
                                </td>
                              );
                            }

                            let content: React.ReactNode;
                            if (isDateKey(key)) {
                              try {
                                content = format(parseISO(String(readField(row, key))), 'yyyy-MM-dd');
                              } catch {
                                content = String(readField(row, key) ?? '');
                              }
                            } else {
                              content = readField(row, key);
                            }
                            if (typeof content === 'number') content = content.toLocaleString();

                            return <td key={key}>{content}</td>;
                          })}
                        </tr>
                      );
                    })
                  ) : (
                    <tr>
                      <td colSpan={tableHeaders.length} style={{ textAlign: 'center', padding: 20 }}>
                        Nenhum dado encontrado.
                      </td>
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
              <div>
                Página {currentPage} de {totalPages}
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

      <Modal
        variant="default"
        title="Executar MPS"
        onClose={() => setIsRunOpen(false)}
        footerContent={
          <div style={{ display: 'flex', gap: 10, justifyContent: 'flex-end' }}>
            <Button
              label="Cancelar"
              scheme="square"
              variant="outline"
              color="default"
              size="md"
              onClick={() => setIsRunOpen(false)}
            />
            <Button
              label="Executar"
              scheme="square"
              variant="contained"
              color="default"
              size="md"
              onClick={() => {
                // Delegate to form submit handler
                const form = document.getElementById('run-mps-form') as HTMLFormElement | null;
                form?.requestSubmit();
              }}
            />
          </div>
        }
        root={{ nativeDivProps: { style: { display: isRunOpen ? 'block' : 'none' } } }}
      >
        <form id="run-mps-form" onSubmit={handleRunSubmitAsync}>
          <div style={{ display: 'grid', gap: 12 }}>
            <Input
              label="Cenário"
              type="text"
              value={formState.cenario || selectedScenario}
              onChange={(e) => setFormState((p) => ({ ...p, cenario: e.target.value }))}
              placeholder="Cenário"
              state={{ error: false, feedback: '' }}
            />
            <Input
              label="Data Início"
              type="month"
              value={formState.data_inicio}
              onChange={(e) => setFormState((p) => ({ ...p, data_inicio: e.target.value }))}
              placeholder="YYYY-MM"
              state={{ error: false, feedback: '' }}
            />
            <Input
              label="Horizonte"
              type="number"
              value={String(formState.horizonte)}
              onChange={(e) => setFormState((p) => ({ ...p, horizonte: Number(e.target.value || 0) }))}
              placeholder="3"
              state={{ error: false, feedback: '' }}
            />
            <DropdownSelect
              label="Granularidade"
              placeholder="Selecione..."
              options={[
                { id: 'd', text: 'diario' },
                { id: 's', text: 'semanal' },
                { id: 'm', text: 'mensal' },
              ]}
              selectedOption={{ id: 'x', text: formState.granularidade }}
              onSelect={(opt) =>
                setFormState((p) => ({ ...p, granularidade: (opt?.text as any) ?? 'mensal' }))
              }
              state={{ error: false, feedback: '' }}
            />
            <div style={{ display: 'flex', gap: 16 }}>
              <Switch
                label="Incluir SO Forecast"
                name="incluirsoforecast"
                size="md"
                checked={formState.incluirsoforecast}
                onChange={(e) =>
                  setFormState((p) => ({ ...p, incluirsoforecast: e.currentTarget.checked }))
                }
              />
              <Switch
                label="Infinito"
                name="infinito"
                size="md"
                checked={formState.infinito}
                onChange={(e) => setFormState((p) => ({ ...p, infinito: e.currentTarget.checked }))}
              />
            </div>
          </div>
        </form>
      </Modal>
    </div>
  );
};

export default Mps;
