import React, { useMemo, useState } from 'react';
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import {
  BarChart3,
  CheckCircle2,
  Layers,
  Newspaper,
  Users,
} from 'lucide-react';
import { useIntranet } from '../../context/IntranetContext';
import { AccessHeatmap } from './AccessHeatmap';
import {
  CHANNEL_ACCESS_DATA,
  CONTENT_CATEGORY_DATA,
  SHIFT_ACCESS_DATA,
  JrcaState,
  UNIT_PERFORMANCE_REPORT,
  getRangeAnalytics,
} from '../../data/mockData';
import { PeriodFilter, PeriodSelection, createPresetPeriod } from '../shared/PeriodFilter';

const STATES: Array<'Todos' | JrcaState> = ['Todos', 'AL', 'PB', 'RN', 'PE', 'AM'];

const tooltipStyle = {
  backgroundColor: '#ffffff',
  border: '1px solid #e2e8f0',
  borderRadius: '10px',
  color: '#0f172a',
  fontSize: '12px',
  boxShadow: '0 12px 28px -10px rgba(15, 23, 42, 0.28)',
  padding: '8px 12px',
};

const tooltipLabelStyle = {
  color: '#64748b',
  fontSize: '11px',
  fontWeight: 600,
  marginBottom: '4px',
};

export const AdminDashboard: React.FC = () => {
  const { portalConfig, setAdminPage } = useIntranet();

  const [selectedPeriod, setSelectedPeriod] = useState<PeriodSelection>(() =>
    createPresetPeriod('30d')
  );
  const [stateFilter, setStateFilter] = useState<'Todos' | JrcaState>('Todos');
  const [chartMetric, setChartMetric] = useState<'trafego' | 'leitura'>('trafego');
  const [breakdownMode, setBreakdownMode] = useState<'estado' | 'marca'>('estado');

  const periodData = useMemo(
    () =>
      getRangeAnalytics(
        selectedPeriod.startDate,
        selectedPeriod.endDate,
        selectedPeriod.preset,
        selectedPeriod.label
      ),
    [selectedPeriod]
  );

  const scopedUnits = useMemo(
    () =>
      stateFilter === 'Todos'
        ? UNIT_PERFORMANCE_REPORT
        : UNIT_PERFORMANCE_REPORT.filter((u) => u.state === stateFilter),
    [stateFilter]
  );

  const networkStats = useMemo(() => {
    const headcount = scopedUnits.reduce((acc, u) => acc + u.headcount, 0);
    const weighted = (fn: (u: typeof scopedUnits[number]) => number) =>
      headcount > 0
        ? Math.round((scopedUnits.reduce((acc, u) => acc + fn(u) * u.headcount, 0) / headcount) * 10) / 10
        : 0;
    return {
      headcount,
      readRate: weighted((u) => u.readRate),
      activeUsersPct: weighted((u) => u.activeUsersPct),
      engagementRate: weighted((u) => u.engagementRate),
    };
  }, [scopedUnits]);

  const seriesTotals = useMemo(() => {
    const totalViews = periodData.series.reduce((a, b) => a + b.visualizacoes, 0);
    const totalInteractions = periodData.series.reduce((a, b) => a + b.interacoes, 0);
    return { totalViews, totalInteractions };
  }, [periodData]);

  const breakdownData = useMemo(() => {
    const keyFn = breakdownMode === 'estado' ? (u: typeof UNIT_PERFORMANCE_REPORT[number]) => u.state : (u: typeof UNIT_PERFORMANCE_REPORT[number]) => u.brand;
    const map = new Map<string, { label: string; headcount: number; readSum: number; engSum: number }>();
    scopedUnits.forEach((u) => {
      const k = keyFn(u);
      const curr = map.get(k) || { label: k, headcount: 0, readSum: 0, engSum: 0 };
      curr.headcount += u.headcount;
      curr.readSum += u.readRate * u.headcount;
      curr.engSum += u.engagementRate * u.headcount;
      map.set(k, curr);
    });
    return Array.from(map.values())
      .map((item) => ({
        label: item.label,
        taxa: Math.round((item.readSum / item.headcount) * 10) / 10,
        engajamento: Math.round((item.engSum / item.headcount) * 10) / 10,
        headcount: item.headcount,
      }))
      .sort((a, b) => b.taxa - a.taxa);
  }, [breakdownMode, scopedUnits]);

  const kpis = [
    {
      label: 'Taxa de leitura obrigatória',
      value: `${networkStats.readRate.toFixed(1).replace('.', ',')}%`,
      detail: periodData.readRateDelta,
      tone: 'text-emerald-700',
      icon: CheckCircle2,
    },
    {
      label: 'Usuários ativos no portal',
      value: `${networkStats.activeUsersPct.toFixed(1).replace('.', ',')}%`,
      detail: `${periodData.activeRateDelta} · tempo médio ${periodData.avgTimeOnPortal}`,
      tone: 'text-emerald-700',
      icon: Users,
    },
    {
      label: 'Visualizações no período',
      value: seriesTotals.totalViews.toLocaleString('pt-BR'),
      detail: periodData.viewsDelta,
      tone: 'text-emerald-700',
      icon: BarChart3,
    },
    {
      label: 'Interações e engajamento',
      value: seriesTotals.totalInteractions.toLocaleString('pt-BR'),
      detail: `${periodData.interactionsDelta}`,
      tone: 'text-emerald-700',
      icon: Newspaper,
    },
    {
      label: 'Base monitorada',
      value: networkStats.headcount.toLocaleString('pt-BR'),
      detail: `${scopedUnits.length} unidade(s) · ${stateFilter === 'Todos' ? '5 estados' : stateFilter}`,
      tone: 'text-slate-500',
      icon: Layers,
    },
  ];

  return (
    <div className="space-y-6">
      {/* Header + Executive Controls */}
      <div className="flex flex-col xl:flex-row xl:items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-bold text-slate-900 tracking-tight">
            Visão geral executiva
          </h1>
          <p className="text-sm text-slate-600 mt-1">
            Tendências de alcance, adesão e engajamento do portal.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <PeriodFilter
            value={selectedPeriod}
            onChange={(val) => {
              if (val) setSelectedPeriod(val);
            }}
            allowAll={false}
          />
          <select
            aria-label="Filtrar por estado"
            value={stateFilter}
            onChange={(e) => setStateFilter(e.target.value as 'Todos' | JrcaState)}
            className="h-9 px-3 rounded-lg border border-slate-200 bg-white text-xs font-medium text-slate-700"
          >
            {STATES.map((uf) => (
              <option key={uf} value={uf}>
                {uf === 'Todos' ? 'Todos os estados' : `Estado: ${uf}`}
              </option>
            ))}
          </select>
          <button
            type="button"
            onClick={() => setAdminPage('relatorios')}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-slate-200 bg-white text-xs font-medium text-slate-700 hover:bg-slate-50 whitespace-nowrap"
          >
            <BarChart3 className="h-3.5 w-3.5" />
            <span>Relatórios completos</span>
          </button>
        </div>
      </div>

      {/* Primary KPI Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-4">
        {kpis.map((k, index) => {
          const Icon = k.icon;
          const seriesKey = (['leituras', 'ativosPct', 'visualizacoes', 'interacoes'] as const)[index];
          const values = seriesKey ? periodData.series.map((point) => point[seriesKey]) : [];
          const min = Math.min(...values);
          const range = Math.max(...values) - min || 1;
          const points = values.map((value, i) => `${i * 120 / Math.max(1, values.length - 1)},${32 - (value - min) / range * 26}`).join(' ');
          return (
            <div key={k.label} className="bg-white border border-slate-200 rounded-2xl p-5 min-w-0 jrca-subtle-card">
              <div className="flex items-center justify-between gap-2 mb-2">
                <span className="text-sm font-medium text-slate-600">{k.label}</span>
                <Icon className="h-3.5 w-3.5 text-slate-400 shrink-0" />
              </div>
              <div className="flex items-center justify-between gap-4">
              <p className="font-display text-3xl font-bold text-slate-900 tabular-nums">
                {k.value}
              </p>
              {values.length > 1 && <svg aria-hidden="true" viewBox="0 0 124 38" className="h-10 w-28 shrink-0 overflow-visible"><polyline points={points} fill="none" stroke={portalConfig.accentColor} strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" /></svg>}
              </div>
              <p className={`text-[11px] mt-1 leading-snug ${k.tone}`}>{k.detail}</p>
            </div>
          );
        })}
      </div>

      <section className="rounded-2xl border border-slate-200 bg-white p-5 flex flex-col sm:flex-row items-center gap-6">
        <div role="meter" aria-label="Engajamento nas unidades selecionadas" aria-valuemin={0} aria-valuemax={100} aria-valuenow={networkStats.engagementRate} className="relative h-28 w-28 shrink-0">
          <svg aria-hidden="true" viewBox="0 0 120 120" className="h-full w-full -rotate-90">
            <circle cx="60" cy="60" r="50" fill="none" stroke="#e2e8f0" strokeWidth="9" />
            <circle cx="60" cy="60" r="50" fill="none" stroke={portalConfig.accentColor} strokeWidth="9" strokeLinecap="round" strokeDasharray={`${Math.min(100, Math.max(0, networkStats.engagementRate)) * Math.PI} ${100 * Math.PI}`} />
          </svg>
          <span className="absolute inset-0 flex items-center justify-center text-2xl font-bold tabular-nums text-slate-900">{Math.round(networkStats.engagementRate)}%</span>
        </div>
        <div className="flex-1 text-center sm:text-left">
          <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">Pessoas e participação</p>
          <h2 className="font-display text-lg font-semibold text-slate-900 mt-1">Engajamento da rede</h2>
          <p className="text-sm text-slate-600 mt-2">Média ponderada pelos colaboradores das {scopedUnits.length} unidades selecionadas.</p>
          <p className="text-xs text-slate-500 mt-1">Indicadores de demonstração · recorte por estado</p>
        </div>
        
      </section>

      {/* Main Executive Charts */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6">
        <section className="xl:col-span-7 bg-white border border-slate-200 rounded-xl p-5 min-w-0">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-4">
            <div>
              <h2 className="font-display text-base font-semibold text-slate-900">
                Evolução de alcance e adesão
              </h2>
              <p className="text-xs text-slate-500">
                {periodData.label} · tempo médio de confirmação: {periodData.avgReadTimeHours}
              </p>
            </div>
            <div className="flex items-center gap-1 bg-slate-100 p-1 rounded-lg self-start sm:self-auto">
              <button
                type="button"
                onClick={() => setChartMetric('trafego')}
                className={`px-2.5 py-1 rounded-md text-xs font-medium whitespace-nowrap ${
                  chartMetric === 'trafego' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600'
                }`}
              >
                Visualizações
              </button>
              <button
                type="button"
                onClick={() => setChartMetric('leitura')}
                className={`px-2.5 py-1 rounded-md text-xs font-medium whitespace-nowrap ${
                  chartMetric === 'leitura' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600'
                }`}
              >
                Leitura e ativos (%)
              </button>
            </div>
          </div>
          <div className="h-72 w-full min-w-0">
            <ResponsiveContainer width="100%" height="100%">
              {chartMetric === 'trafego' ? (
                <AreaChart data={periodData.series}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />
                  <XAxis dataKey="periodo" tick={{ fontSize: 11, fill: '#64748b' }} axisLine={false} tickLine={false} />
                  <YAxis tick={{ fontSize: 11, fill: '#64748b' }} axisLine={false} tickLine={false} />
                  <Tooltip contentStyle={tooltipStyle} labelStyle={tooltipLabelStyle} />
                  <Area
                    type="monotone"
                    dataKey="visualizacoes"
                    name="Visualizações"
                    stroke={portalConfig.accentColor}
                    fill={portalConfig.accentColor}
                    fillOpacity={0.12}
                    strokeWidth={2}
                  />
                  <Area
                    type="monotone"
                    dataKey="interacoes"
                    name="Interações"
                    stroke="#0f172a"
                    fill="#0f172a"
                    fillOpacity={0.07}
                    strokeWidth={2}
                  />
                </AreaChart>
              ) : (
                <AreaChart data={periodData.series}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />
                  <XAxis dataKey="periodo" tick={{ fontSize: 11, fill: '#64748b' }} axisLine={false} tickLine={false} />
                  <YAxis domain={[50, 100]} unit="%" tick={{ fontSize: 11, fill: '#64748b' }} axisLine={false} tickLine={false} />
                  <Tooltip contentStyle={tooltipStyle} labelStyle={tooltipLabelStyle} />
                  <Area
                    type="monotone"
                    dataKey="leituras"
                    name="Confirmação de leitura (%)"
                    stroke={portalConfig.accentColor}
                    fill={portalConfig.accentColor}
                    fillOpacity={0.12}
                    strokeWidth={2}
                  />
                  <Area
                    type="monotone"
                    dataKey="ativosPct"
                    name="Usuários ativos (%)"
                    stroke="#0f172a"
                    fill="#0f172a"
                    fillOpacity={0.06}
                    strokeWidth={2}
                  />
                </AreaChart>
              )}
            </ResponsiveContainer>
          </div>
        </section>

        <section className="xl:col-span-5 bg-white border border-slate-200 rounded-xl p-5 min-w-0">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-4">
            <div>
              <h2 className="font-display text-base font-semibold text-slate-900">
                Leitura obrigatória {breakdownMode === 'estado' ? 'por estado' : 'por marca'}
              </h2>
              <p className="text-xs text-slate-500">
                Média ponderada pelo quadro de colaboradores
              </p>
            </div>
            <div className="flex items-center gap-1 bg-slate-100 p-1 rounded-lg self-start sm:self-auto">
              <button
                type="button"
                onClick={() => setBreakdownMode('estado')}
                className={`px-2.5 py-1 rounded-md text-xs font-medium whitespace-nowrap ${
                  breakdownMode === 'estado' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600'
                }`}
              >
                Estado
              </button>
              <button
                type="button"
                onClick={() => setBreakdownMode('marca')}
                className={`px-2.5 py-1 rounded-md text-xs font-medium whitespace-nowrap ${
                  breakdownMode === 'marca' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600'
                }`}
              >
                Marca
              </button>
            </div>
          </div>
          <div className="h-72 w-full min-w-0">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={breakdownData}
                layout="vertical"
                margin={{ top: 0, right: 16, left: 4, bottom: 0 }}
              >
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" horizontal={false} />
                <XAxis type="number" domain={[80, 100]} unit="%" tick={{ fontSize: 11, fill: '#64748b' }} axisLine={false} tickLine={false} />
                <YAxis type="category" dataKey="label" width={82} tick={{ fontSize: 11, fill: '#334155' }} axisLine={false} tickLine={false} />
                <Tooltip contentStyle={tooltipStyle} labelStyle={tooltipLabelStyle} />
                <Bar
                  dataKey="taxa"
                  name="Leitura obrigatória (%)"
                  fill={portalConfig.accentColor}
                  radius={[0, 4, 4, 0]}
                  barSize={breakdownMode === 'estado' ? 24 : 14}
                />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </section>
      </div>

      <div className="grid gap-6 xl:grid-cols-3">
      {/* Devices Donut */}
        <section className="bg-white border border-slate-200 rounded-xl p-5 min-w-0">
          <h2 className="font-display text-base font-semibold text-slate-900">
            Dispositivos de acesso
          </h2>
          <p className="text-xs text-slate-500 mt-0.5 mb-3">
            Distribuição das sessões por dispositivo
          </p>
          <div className="flex flex-col sm:flex-row items-center gap-4">
            <div className="h-44 w-44 shrink-0">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={CHANNEL_ACCESS_DATA}
                    dataKey="value"
                    nameKey="name"
                    innerRadius={48}
                    outerRadius={72}
                    paddingAngle={2}
                    strokeWidth={0}
                  >
                    {CHANNEL_ACCESS_DATA.map((entry) => (
                      <Cell key={entry.name} fill={entry.color} />
                    ))}
                  </Pie>
                  <Tooltip contentStyle={tooltipStyle} labelStyle={tooltipLabelStyle} />
                </PieChart>
              </ResponsiveContainer>
            </div>
            <div className="flex-1 w-full divide-y divide-slate-100">
              {CHANNEL_ACCESS_DATA.map((ch) => (
                <div key={ch.name} className="py-2 first:pt-0 last:pb-0 flex items-center justify-between gap-2 text-xs">
                  <span className="inline-flex items-center gap-2 text-slate-700 font-medium">
                    <span className="h-2.5 w-2.5 rounded-xs shrink-0" style={{ backgroundColor: ch.color }} />
                    {ch.name}
                  </span>
                  <span className="font-mono tabular-nums text-slate-900 font-semibold">
                    {ch.value}% <span className="text-slate-400 font-normal">· {ch.sessions.toLocaleString('pt-BR')}</span>
                  </span>
                </div>
              ))}
            </div>
          </div>
        </section>

            <section className="bg-white border border-slate-200 rounded-xl p-5 min-w-0">
              <h2 className="font-display text-base font-semibold text-slate-900">
                Desempenho por categoria de conteúdo
              </h2>
              <p className="text-xs text-slate-500 mt-0.5 mb-4">
                Taxa média de leitura obrigatória (%) por tipo de publicação
              </p>
              <div className="h-64 w-full min-w-0">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={CONTENT_CATEGORY_DATA} layout="vertical" margin={{ left: 8, right: 12 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" horizontal={false} />
                    <XAxis type="number" domain={[70, 100]} unit="%" tick={{ fontSize: 11, fill: '#64748b' }} axisLine={false} tickLine={false} />
                    <YAxis type="category" dataKey="categoria" width={88} tick={{ fontSize: 11, fill: '#334155' }} axisLine={false} tickLine={false} />
                    <Tooltip contentStyle={tooltipStyle} labelStyle={tooltipLabelStyle} />
                    <Bar dataKey="leitura" name="Leitura média (%)" fill={portalConfig.accentColor} radius={[0, 4, 4, 0]} barSize={18} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </section>
            <section className="bg-white border border-slate-200 rounded-xl p-5 min-w-0">
              <h2 className="font-display text-base font-semibold text-slate-900">
                Adesão por turno de trabalho
              </h2>
              <p className="text-xs text-slate-500 mt-0.5 mb-4">
                Identificação de gaps de comunicação em turnos operacionais
              </p>
              <div className="h-48 w-full min-w-0">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={SHIFT_ACCESS_DATA}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />
                    <XAxis dataKey="turno" tick={{ fontSize: 12, fill: '#64748b' }} axisLine={false} tickLine={false} />
                    <YAxis domain={[0, 100]} unit="%" tick={{ fontSize: 11, fill: '#64748b' }} axisLine={false} tickLine={false} />
                    <Tooltip contentStyle={tooltipStyle} labelStyle={tooltipLabelStyle} />
                    <Bar dataKey="leitura" name="Leitura obrigatória (%)" fill={portalConfig.accentColor} radius={[4, 4, 0, 0]} />
                    <Bar dataKey="engajamento" name="Engajamento ativo (%)" fill="#0f172a" radius={[4, 4, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </section>
      </div>
      <AccessHeatmap units={scopedUnits} />
    </div>
  );
};
