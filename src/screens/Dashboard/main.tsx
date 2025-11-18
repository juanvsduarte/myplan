import React from 'react';

import { BarChart3, Package, Heart } from 'lucide-react';
import {
  ResponsiveContainer,
  CartesianGrid,
  XAxis,
  YAxis,
  Tooltip,
  Legend,
  BarChart,
  Bar,
  LineChart,
  Line,
} from 'recharts';

import './styles.scss';
import type { DashboardProps } from './types';

type ProdRow = { month: string; planejado: number; executado: number };
type StockRow = { month: string; minimo: number; alvo: number; final: number; realizado: number };

const prodData: ProdRow[] = [
  { month: 'Jan', planejado: 1000, executado: 950 },
  { month: 'Fev', planejado: 1100, executado: 1030 },
  { month: 'Mar', planejado: 1250, executado: 1210 },
  { month: 'Abr', planejado: 1120, executado: 1100 },
  { month: 'Mai', planejado: 1300, executado: 1260 },
  { month: 'Jun', planejado: 1400, executado: 1380 },
];

const stockData: StockRow[] = [
  { month: 'Jan', minimo: 90, alvo: 180, final: 165, realizado: 160 },
  { month: 'Fev', minimo: 95, alvo: 205, final: 195, realizado: 190 },
  { month: 'Mar', minimo: 105, alvo: 235, final: 240, realizado: 230 },
  { month: 'Abr', minimo: 115, alvo: 220, final: 210, realizado: 205 },
  { month: 'Mai', minimo: 130, alvo: 250, final: 235, realizado: 240 },
  { month: 'Jun', minimo: 145, alvo: 300, final: 295, realizado: 290 },
];

const Dashboard: React.FC<DashboardProps> = () => {
  const producedPct = 98.2;
  const stocksPct = 103;
  const healthPct = 96;

  return (
    <div className="dashboard-analysis">
      <div className="dashboard-analysis__container">
        {/* Metric cards */}
        <section className="dashboard-analysis__metrics">
          <div className="dashboard-analysis__metric-card" data-tooltip="Planejado vs. Executado">
            <div className="dashboard-analysis__metric-header">
              <span className="dashboard-analysis__metric-label">% Produzido</span>
              <BarChart3 className="dashboard-analysis__metric-icon" />
            </div>
            <div className="dashboard-analysis__metric-body">
              <div className="dashboard-analysis__metric-value">{producedPct.toFixed(1)}%</div>
              <div className="dashboard-analysis__metric-helper">Planejado vs. Executado</div>
            </div>
          </div>

          <div className="dashboard-analysis__metric-card" data-tooltip="Planejado vs. Final">
            <div className="dashboard-analysis__metric-header">
              <span className="dashboard-analysis__metric-label">% Estoques</span>
              <Package className="dashboard-analysis__metric-icon" />
            </div>
            <div className="dashboard-analysis__metric-body">
              <div className="dashboard-analysis__metric-value">{stocksPct}%</div>
              <div className="dashboard-analysis__metric-helper">Planejado vs. Final</div>
            </div>
          </div>

          <div className="dashboard-analysis__metric-card" data-tooltip="Itens na política">
            <div className="dashboard-analysis__metric-header">
              <span className="dashboard-analysis__metric-label">% Saúde do Estoque</span>
              <Heart className="dashboard-analysis__metric-icon" />
            </div>
            <div className="dashboard-analysis__metric-body">
              <div className="dashboard-analysis__metric-value">{healthPct}%</div>
              <div className="dashboard-analysis__metric-helper">Itens na política</div>
            </div>
          </div>
        </section>

        {/* Charts grid */}
        <section className="dashboard-analysis__charts-grid">
          <div className="dashboard-analysis__card">
            <div className="dashboard-analysis__card-header">
              <div>
                <div className="dashboard-analysis__card-title">Produzido (Planejado vs. Executado)</div>
              </div>
            </div>
            <div className="dashboard-analysis__chart">
              <ResponsiveContainer>
                <BarChart data={prodData}>
                  <CartesianGrid vertical={false} stroke="#e5e7eb" />
                  <XAxis dataKey="month" tickLine={false} axisLine={false} tickMargin={8} />
                  <YAxis tickLine={false} axisLine={false} tickMargin={8} />
                  <Tooltip cursor={false} />
                  <Legend />
                  <Bar dataKey="planejado" name="Planejado" fill="#f59e0b" radius={[4,4,0,0]} />
                  <Bar dataKey="executado" name="Executado" fill="#0f766e" radius={[4,4,0,0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>

          <div className="dashboard-analysis__card">
            <div className="dashboard-analysis__card-header">
              <div>
                <div className="dashboard-analysis__card-title">Estoques (Mínimo, Alvo, Final, Realizado)</div>
              </div>
            </div>
            <div className="dashboard-analysis__chart">
              <ResponsiveContainer>
                <LineChart data={stockData}>
                  <CartesianGrid vertical={false} stroke="#e5e7eb" />
                  <XAxis dataKey="month" tickLine={false} axisLine={false} tickMargin={8} />
                  <YAxis tickLine={false} axisLine={false} tickMargin={8} />
                  <Tooltip cursor={false} />
                  <Legend />
                  <Line type="monotone" dataKey="minimo" name="Mínimo" stroke="#ef4444" strokeDasharray="4 4" dot={false} />
                  <Line type="monotone" dataKey="alvo" name="Alvo" stroke="#f59e0b" dot={false} />
                  <Line type="monotone" dataKey="final" name="Final" stroke="#0ea5e9" dot={{ r: 3 }} />
                  <Line type="monotone" dataKey="realizado" name="Realizado" stroke="#065f46" dot={{ r: 3 }} />
                </LineChart>
              </ResponsiveContainer>
            </div>
          </div>
        </section>
      </div>
    </div>
  );
};

export default Dashboard;

