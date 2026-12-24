import React, { useMemo, useState } from 'react';
import {
  ArrowDown,
  ArrowUp,
  CheckCircle2,
  ChevronDown,
  Download,
  Search,
} from 'lucide-react';
import { useIntranet } from '../../context/IntranetContext';
import {
  CHANNEL_ACCESS_DATA,
  CONTENT_CATEGORY_DATA,
  DEPARTMENT_ENGAGEMENT_DATA,
  JrcaState,
  MEETING_ROOMS,
  SHIFT_ACCESS_DATA,
  UNIT_PERFORMANCE_REPORT,
  UnitPerformanceMetric,
  getRangeAnalytics,
} from '../../data/mockData';
import { PeriodFilter, PeriodSelection, createPresetPeriod, dateInPeriod } from '../shared/PeriodFilter';
import { OperationsMonitoring } from './OperationsMonitoring';
import { hasVacation } from '../../utils/vacation';
import { ReadConfirmationsModal } from './ReadConfirmationsModal';

type ReportTab = 'operacoes' | 'executivo' | 'unidades' | 'comunicados' | 'pessoas_sistemas';
type UnitSortField =
  | 'unit'
  | 'headcount'
  | 'activeUsersPct'
  | 'readRate'
  | 'engagementRate'
  | 'mandatoryDocsRate'
  | 'systemsAdoptionPct'
  | 'pendingConfirmations'
  | 'avgResponseHours';

const STATES: Array<'Todos' | JrcaState> = ['Todos', 'AL', 'PB', 'RN', 'PE', 'AM'];

function escapeCsvCell(value: string | number): string {
  const s = String(value ?? '');
  if (/[;"\n\r]/.test(s)) {
    return `"${s.replace(/"/g, '""')}"`;
  }
  return s;
}

function triggerCsvDownload(filename: string, headers: string[], rows: Array<Array<string | number>>) {
  const csv = [
    headers.map(escapeCsvCell).join(';'),
    ...rows.map((r) => r.map(escapeCsvCell).join(';')),
  ].join('\r\n');
  const blob = new Blob([`\uFEFF${csv}`], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.setAttribute('download', filename);
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

export const AdminReports: React.FC = () => {
  const {
    employees,
    publications,
    documents,
    events,
    reservations,
    campaigns,
    systems,
    portalConfig,
    pushToast,
  } = useIntranet();

  const [activeTab, setActiveTab] = useState<ReportTab>('operacoes');
  const [execPeriod, setExecPeriod] = useState<PeriodSelection>(() => createPresetPeriod('30d'));
  const [commsPeriod, setCommsPeriod] = useState<PeriodSelection | null>(null);
  const [stateFilter, setStateFilter] = useState<'Todos' | JrcaState>('Todos');
  const [brandFilter, setBrandFilter] = useState<string>('Todas');
  const [unitSearch, setUnitSearch] = useState('');
  const [onlyAttentionUnits, setOnlyAttentionUnits] = useState(false);
  const [unitSort, setUnitSort] = useState<{ field: UnitSortField; dir: 'asc' | 'desc' }>({
    field: 'readRate',
    dir: 'desc',
  });

  const [pubSearch, setPubSearch] = useState('');
  const [pubKindFilter, setPubKindFilter] = useState<'todos' | 'mural' | 'social'>('todos');
  const [pubPriorityFilter, setPubPriorityFilter] = useState<'todas' | 'urgente' | 'alta' | 'normal'>('todas');

  const [modalTarget, setModalTarget] = useState<{
    title: string;
    subtitle: string;
    confirmedByIds: string[];
  } | null>(null);

  const periodData = useMemo(
    () =>
      getRangeAnalytics(
        execPeriod.startDate,
        execPeriod.endDate,
        execPeriod.preset,
        execPeriod.label
      ),
    [execPeriod]
  );

  const exportPeriodSlug =
    activeTab === 'comunicados'
      ? commsPeriod
        ? `${commsPeriod.startDate}_${commsPeriod.endDate}`
        : 'todos'
      : `${execPeriod.startDate}_${execPeriod.endDate}`;

  const brands = useMemo(() => {
    const unique = Array.from(new Set(UNIT_PERFORMANCE_REPORT.map((u) => u.brand)));
    return ['Todas', ...unique];
  }, []);

  const filteredUnits = useMemo(() => {
    return UNIT_PERFORMANCE_REPORT.filter((u) => {
      if (stateFilter !== 'Todos' && u.state !== stateFilter) return false;
      if (brandFilter !== 'Todas' && u.brand !== brandFilter) return false;
      if (onlyAttentionUnits && u.readRate >= 90) return false;
      if (unitSearch.trim()) {
        const q = unitSearch.toLowerCase();
        return (
          u.unit.toLowerCase().includes(q) ||
          u.city.toLowerCase().includes(q) ||
          u.brand.toLowerCase().includes(q)
        );
      }
      return true;
    });
  }, [stateFilter, brandFilter, onlyAttentionUnits, unitSearch]);

  const sortedUnits = useMemo(() => {
    return [...filteredUnits].sort((a, b) => {
      const av = a[unitSort.field];
      const bv = b[unitSort.field];
      if (typeof av === 'string' && typeof bv === 'string') {
        return unitSort.dir === 'asc' ? av.localeCompare(bv) : bv.localeCompare(av);
      }
      return unitSort.dir === 'asc' ? Number(av) - Number(bv) : Number(bv) - Number(av);
    });
  }, [filteredUnits, unitSort]);

  const unitTotals = useMemo(() => {
    const base = filteredUnits;
    const headcount = base.reduce((a, u) => a + u.headcount, 0);
    const pending = base.reduce((a, u) => a + u.pendingConfirmations, 0);
    const wAvg = (fn: (u: UnitPerformanceMetric) => number) =>
      headcount > 0
        ? Math.round((base.reduce((a, u) => a + fn(u) * u.headcount, 0) / headcount) * 10) / 10
        : 0;
    return {
      headcount,
      pending,
      activeUsersPct: wAvg((u) => u.activeUsersPct),
      readRate: wAvg((u) => u.readRate),
      engagementRate: wAvg((u) => u.engagementRate),
      mandatoryDocsRate: wAvg((u) => u.mandatoryDocsRate),
      systemsAdoptionPct: wAvg((u) => u.systemsAdoptionPct),
      avgResponseHours: wAvg((u) => u.avgResponseHours),
    };
  }, [filteredUnits]);

  const filteredPublications = useMemo(() => {
    return publications
      .filter((p) => p.status === 'publicado')
      .filter((p) => (pubKindFilter === 'todos' ? true : p.kind === pubKindFilter))
      .filter((p) => (pubPriorityFilter === 'todas' ? true : p.priority === pubPriorityFilter))
      .filter((p) =>
        pubSearch.trim()
          ? p.title.toLowerCase().includes(pubSearch.toLowerCase()) ||
            p.category.toLowerCase().includes(pubSearch.toLowerCase())
          : true
      )
      .filter((p) => dateInPeriod(p.publishedAt || p.createdAt, commsPeriod))
      .sort((a, b) => b.views - a.views);
  }, [publications, pubKindFilter, pubPriorityFilter, pubSearch, commsPeriod]);

  const totalViews = publications.reduce((a, b) => a + b.views, 0);
  const totalLikes = publications.reduce((a, b) => a + b.likes, 0);
  const totalComments = publications.reduce((a, b) => a + b.comments.length, 0);
  const totalShares = publications.reduce((a, b) => a + b.shares, 0);
  const engagementRateGlobal =
    totalViews > 0 ? Math.round(((totalLikes + totalComments + totalShares) / totalViews) * 1000) / 10 : 0;

  const totalDocDownloads = documents.reduce((a, d) => a + d.downloads, 0);
  const mandatoryDocs = documents.filter((d) => d.mandatory || d.requiresReadConfirmation);
  const totalSystemClicks = systems.reduce((a, s) => a + s.clicks, 0);
  const sortedSystems = [...systems].sort((a, b) => b.clicks - a.clicks);
  const sortedDocs = [...documents].sort((a, b) => b.downloads - a.downloads);

  const roleCounts = useMemo(() => {
    const active = employees.filter((e) => e.active);
    return {
      total: active.length,
      colaborador: active.filter((e) => e.accessRole === 'colaborador').length,
      gestor: active.filter((e) => e.accessRole === 'gestor').length,
      analista_dp: active.filter((e) => e.accessRole === 'analista_dp').length,
      administrador: active.filter((e) => e.accessRole === 'administrador').length,
      probation: active.filter((e) => e.probationEndsAt).length,
      upcomingVacation: active.filter((e) => hasVacation(e)).length,
    };
  }, [employees]);

  const toggleSort = (field: UnitSortField) => {
    setUnitSort((prev) =>
      prev.field === field
        ? { field, dir: prev.dir === 'asc' ? 'desc' : 'asc' }
        : { field, dir: field === 'unit' ? 'asc' : 'desc' }
    );
  };

  const renderSortIcon = (field: UnitSortField) => {
    if (unitSort.field !== field) return null;
    return unitSort.dir === 'asc' ? (
      <ArrowUp className="h-3 w-3 inline ml-1" />
    ) : (
      <ArrowDown className="h-3 w-3 inline ml-1" />
    );
  };

  const handleExportCsv = () => {
    if (activeTab === 'unidades') {
      const headers = [
        'Unidade',
        'Marca',
        'Cidade',
        'Estado',
        'Colaboradores',
        'Ativos (%)',
        'Leitura Obrigatória (%)',
        'Engajamento (%)',
        'Docs Obrigatórios (%)',
        'Adoção Sistemas (%)',
        'Pendências',
        'Tempo Médio Leitura (h)',
      ];
      const rows = sortedUnits.map((u) => [
        u.unit,
        u.brand,
        u.city,
        u.state,
        u.headcount,
        u.activeUsersPct,
        u.readRate,
        u.engagementRate,
        u.mandatoryDocsRate,
        u.systemsAdoptionPct,
        u.pendingConfirmations,
        u.avgResponseHours,
      ]);
      triggerCsvDownload(`jrca_unidades_${exportPeriodSlug}.csv`, headers, rows);
    } else if (activeTab === 'comunicados') {
      const headers = [
        'Título',
        'Canal',
        'Categoria',
        'Prioridade',
        'Publicado em',
        'Visualizações',
        'Curtidas',
        'Comentários',
        'Compartilhamentos',
        'Taxa Engajamento (%)',
        'Confirmações',
      ];
      const rows = filteredPublications.map((p) => [
        p.title,
        p.kind === 'mural' ? 'Mural' : 'Rede Social',
        p.category,
        p.priority,
        p.publishedAt,
        p.views,
        p.likes,
        p.comments.length,
        p.shares,
        p.views > 0 ? (((p.likes + p.comments.length + p.shares) / p.views) * 100).toFixed(1) : '0',
        p.requiresReadConfirmation ? p.confirmedByIds.length : 'N/A',
      ]);
      triggerCsvDownload(`jrca_comunicados_${exportPeriodSlug}.csv`, headers, rows);
    } else if (activeTab === 'pessoas_sistemas') {
      const headers = ['Sistema', 'Categoria', 'SSO', 'Status', 'Acessos', 'Participação (%)'];
      const rows = sortedSystems.map((s) => [
        s.name,
        s.category,
        s.ssoEnabled ? 'Sim' : 'Não',
        s.active ? 'Ativo' : 'Inativo',
        s.clicks,
        totalSystemClicks > 0 ? ((s.clicks / totalSystemClicks) * 100).toFixed(1) : '0',
      ]);
      triggerCsvDownload(`jrca_sistemas_${exportPeriodSlug}.csv`, headers, rows);
    } else {
      const headers = ['Departamento', 'Colaboradores', 'Leitura (%)', 'Engajamento (%)', 'Docs Obrigatórios (%)', 'Uso SSO (%)'];
      const rows = DEPARTMENT_ENGAGEMENT_DATA.map((d) => [
        d.department,
        d.headcount,
        d.readRate,
        d.engagementRate,
        d.docsRate,
        d.ssoRate,
      ]);
      triggerCsvDownload(`jrca_executivo_${exportPeriodSlug}.csv`, headers, rows);
    }
    pushToast('Relatório exportado', `Arquivo CSV da aba atual baixado com sucesso.`);
  };

  const tabItems: Array<[ReportTab, string]> = [
    ['operacoes', 'Acompanhamento'],
    ['executivo', 'Visão executiva'],
    ['unidades', `Unidades e marcas (${filteredUnits.length})`],
    ['comunicados', `Comunicados e leitura (${filteredPublications.length})`],
    ['pessoas_sistemas', 'Pessoas, eventos e sistemas'],
  ];

  return (
    <div className="space-y-6">
      {/* Header + Global Controls */}
      <div className="flex flex-col xl:flex-row xl:items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-bold text-slate-900 tracking-tight">
            Relatórios e métricas
          </h1>
          <p className="text-sm text-slate-600 mt-1">
            Acompanhe pendências e consulte os indicadores detalhados por unidade, conteúdo e sistema.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {activeTab === 'executivo' && (
            <PeriodFilter
              value={execPeriod}
              onChange={(val) => {
                if (val) setExecPeriod(val);
              }}
              allowAll={false}
            />
          )}
          {activeTab === 'comunicados' && (
            <PeriodFilter
              value={commsPeriod}
              onChange={setCommsPeriod}
              allowAll={true}
            />
          )}
          {(activeTab === 'executivo' || activeTab === 'operacoes' || activeTab === 'unidades') && <><select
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
          <select
            aria-label="Filtrar por marca"
            value={brandFilter}
            onChange={(e) => setBrandFilter(e.target.value)}
            className="h-9 px-3 rounded-lg border border-slate-200 bg-white text-xs font-medium text-slate-700 max-w-[180px]"
          >
            {brands.map((b) => (
              <option key={b} value={b}>
                {b === 'Todas' ? 'Todas as marcas' : b}
              </option>
            ))}
          </select></>}
          {activeTab !== 'operacoes' && <button
            type="button"
            onClick={handleExportCsv}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-semibold text-white whitespace-nowrap"
            style={{ backgroundColor: portalConfig.accentColor }}
          >
            <Download className="h-3.5 w-3.5" />
            <span>Exportar CSV</span>
          </button>}
        </div>
      </div>

      {/* Section Tabs — compact dropdown on mobile, single-row underline tabs on desktop */}
      <div className="md:hidden">
        <label htmlFor="report-section-select" className="sr-only">
          Seção do relatório
        </label>
        <div className="relative">
          <select
            id="report-section-select"
            value={activeTab}
            onChange={(e) => setActiveTab(e.target.value as ReportTab)}
            className="w-full h-10 pl-3.5 pr-9 rounded-xl border border-slate-200 bg-white text-sm font-semibold text-slate-900 appearance-none shadow-2xs focus:outline-none focus:border-blue-600 focus:ring-2 focus:ring-blue-100"
          >
            {tabItems.map(([id, label]) => (
              <option key={id} value={id}>
                {label}
              </option>
            ))}
          </select>
          <ChevronDown className="h-4 w-4 text-slate-500 pointer-events-none absolute right-3 top-1/2 -translate-y-1/2" />
        </div>
      </div>
      <div className="hidden md:flex items-center gap-1 border-b border-slate-200 overflow-x-auto">
        {tabItems.map(([id, label]) => (
          <button
            key={id}
            type="button"
            onClick={() => setActiveTab(id)}
            className={`px-3.5 py-2.5 text-sm font-medium border-b-2 transition-colors whitespace-nowrap shrink-0 -mb-px ${
              activeTab === id
                ? 'border-blue-700 text-slate-900'
                : 'border-transparent text-slate-500 hover:text-slate-800'
            }`}
          >
            {label}
          </button>
        ))}
      </div>

      {activeTab === 'operacoes' && (
        <OperationsMonitoring units={filteredUnits} hasUnitFilter={stateFilter !== 'Todos' || brandFilter !== 'Todas'} onViewUnits={() => setActiveTab('unidades')} />
      )}

      {/* TAB 1: VISÃO EXECUTIVA */}
      {activeTab === 'executivo' && (
        <div className="space-y-6">
          <div className="grid grid-cols-2 md:grid-cols-3 xl:grid-cols-6 gap-4">
            {[
              { label: 'Leitura obrigatória', value: `${unitTotals.readRate.toFixed(1).replace('.', ',')}%`, detail: periodData.readRateDelta, tone: 'text-emerald-700' },
              { label: 'Adesão ativa', value: `${unitTotals.activeUsersPct.toFixed(1).replace('.', ',')}%`, detail: `${periodData.activeRateDelta} · ${periodData.avgTimeOnPortal}`, tone: 'text-emerald-700' },
              { label: 'Taxa de engajamento', value: `${engagementRateGlobal.toFixed(1).replace('.', ',')}%`, detail: `${(totalLikes + totalComments + totalShares).toLocaleString('pt-BR')} interações`, tone: 'text-slate-500' },
              { label: 'Docs obrigatórios', value: `${unitTotals.mandatoryDocsRate.toFixed(1).replace('.', ',')}%`, detail: `${totalDocDownloads.toLocaleString('pt-BR')} downloads`, tone: 'text-emerald-700' },
              { label: 'Acessos SSO', value: periodData.ssoClicks.toLocaleString('pt-BR'), detail: `${periodData.ssoDelta} no período`, tone: 'text-emerald-700' },
              { label: 'Tempo médio leitura', value: `${unitTotals.avgResponseHours.toFixed(1).replace('.', ',')}h`, detail: `${unitTotals.pending} pendências`, tone: 'text-slate-500' },
            ].map((item) => (
              <div key={item.label} className="bg-white border border-slate-200 rounded-xl p-4 min-w-0">
                <p className="text-xs font-medium text-slate-500 truncate">{item.label}</p>
                <p className="font-display text-2xl font-bold text-slate-900 mt-1 tabular-nums">
                  {item.value}
                </p>
                <p className={`text-[11px] mt-1 ${item.tone}`}>{item.detail}</p>
              </div>
            ))}
          </div>

          <div className="grid gap-6 lg:grid-cols-2">
            <section className="rounded-xl border border-slate-200 bg-white p-5">
              <h2 className="font-display font-semibold text-slate-900">Leitura e adesão por período</h2>
              <table className="mt-3 w-full text-left text-sm tabular-nums">
                <thead><tr><th scope="col">Período</th><th scope="col" className="text-right">Leitura</th><th scope="col" className="text-right">Usuários ativos</th></tr></thead>
                <tbody className="divide-y divide-slate-100">
                  {periodData.series.map(point => <tr key={point.periodo}><th scope="row" className="py-2 font-medium">{point.periodo}</th><td className="text-right">{point.leituras}%</td><td className="text-right">{point.ativosPct}%</td></tr>)}
                </tbody>
              </table>
            </section>
            <section className="rounded-xl border border-slate-200 bg-white p-5">
              <h2 className="font-display font-semibold text-slate-900">Sessões por dispositivo</h2>
              <table className="mt-3 w-full text-left text-sm tabular-nums">
                <thead><tr><th scope="col">Dispositivo</th><th scope="col" className="text-right">Sessões</th><th scope="col" className="text-right">Participação</th></tr></thead>
                <tbody className="divide-y divide-slate-100">
                  {CHANNEL_ACCESS_DATA.map(channel => <tr key={channel.name}><th scope="row" className="py-2 font-medium">{channel.name}</th><td className="text-right">{channel.sessions.toLocaleString('pt-BR')}</td><td className="text-right">{channel.value}%</td></tr>)}
                </tbody>
              </table>
            </section>
          </div>

          <div className="grid gap-6 lg:grid-cols-2">
            <section className="overflow-x-auto rounded-xl border border-slate-200 bg-white p-5">
              <h2 className="font-display font-semibold text-slate-900">Desempenho por categoria</h2>
              <table className="mt-3 w-full text-left text-sm tabular-nums">
                <thead><tr><th scope="col">Categoria</th><th scope="col" className="text-right">Publicações</th><th scope="col" className="text-right">Leitura</th><th scope="col" className="text-right">Média de views</th></tr></thead>
                <tbody className="divide-y divide-slate-100">
                  {CONTENT_CATEGORY_DATA.map(category => (
                    <tr key={category.categoria}>
                      <th scope="row" className="py-2 font-medium">{category.categoria}</th>
                      <td className="text-right">{category.publicacoes}</td>
                      <td className="text-right">{category.leitura}%</td>
                      <td className="text-right">{category.mediaViews.toLocaleString('pt-BR')}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </section>
            <section className="overflow-x-auto rounded-xl border border-slate-200 bg-white p-5">
              <h2 className="font-display font-semibold text-slate-900">Adesão por turno</h2>
              <table className="mt-3 w-full text-left text-sm tabular-nums">
                <thead><tr><th scope="col">Turno</th><th scope="col" className="text-right">Leitura</th><th scope="col" className="text-right">Engajamento</th></tr></thead>
                <tbody className="divide-y divide-slate-100">
                  {SHIFT_ACCESS_DATA.map(shift => (
                    <tr key={shift.turno}>
                      <th scope="row" className="py-2 font-medium">{shift.turno}</th>
                      <td className="text-right">{shift.leitura}%</td>
                      <td className="text-right">{shift.engajamento}%</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </section>
          </div>

          {/* Department Engagement Table */}
          <section className="bg-white border border-slate-200 rounded-xl overflow-hidden">
            <div className="px-5 py-4 border-b border-slate-100">
              <h2 className="font-display text-base font-semibold text-slate-900">
                Indicadores consolidados por departamento
              </h2>
              <p className="text-xs text-slate-500 mt-0.5">
                Visão comparativa de leitura obrigatória, engajamento, documentos e uso de SSO
              </p>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-slate-200 bg-slate-50 text-xs font-medium text-slate-500">
                    <th className="py-3 px-4">Departamento</th>
                    <th className="py-3 px-4 text-right whitespace-nowrap">Colaboradores</th>
                    <th className="py-3 px-4 text-right whitespace-nowrap">Leitura obrig.</th>
                    <th className="py-3 px-4 text-right whitespace-nowrap">Engajamento</th>
                    <th className="py-3 px-4 text-right whitespace-nowrap">Docs obrig.</th>
                    <th className="py-3 px-4 text-right whitespace-nowrap">Adoção SSO</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 text-sm">
                  {DEPARTMENT_ENGAGEMENT_DATA.map((d) => (
                    <tr key={d.department} className="hover:bg-slate-50">
                      <td className="py-2.5 px-4 font-medium text-slate-900 whitespace-nowrap">{d.department}</td>
                      <td className="py-2.5 px-4 text-right font-mono text-xs tabular-nums text-slate-600">{d.headcount}</td>
                      <td className={`py-2.5 px-4 text-right font-mono text-xs font-semibold tabular-nums ${d.readRate < 90 ? 'text-amber-700' : 'text-emerald-700'}`}>{d.readRate}%</td>
                      <td className="py-2.5 px-4 text-right font-mono text-xs tabular-nums text-slate-700">{d.engagementRate}%</td>
                      <td className="py-2.5 px-4 text-right font-mono text-xs tabular-nums text-slate-700">{d.docsRate}%</td>
                      <td className="py-2.5 px-4 text-right font-mono text-xs tabular-nums text-slate-700">{d.ssoRate}%</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>
        </div>
      )}

      {/* TAB 2: UNIDADES E MARCAS */}
      {activeTab === 'unidades' && (
        <div className="space-y-6">
          <section className="bg-white border border-slate-200 rounded-xl overflow-hidden">
            <div className="px-5 py-4 border-b border-slate-100 flex flex-col lg:flex-row lg:items-center justify-between gap-3">
              <div>
                <h2 className="font-display text-base font-semibold text-slate-900">
                  Matriz completa de desempenho por unidade ({sortedUnits.length})
                </h2>
                <p className="text-xs text-slate-500 mt-0.5">
                  Clique nos cabeçalhos das colunas para ordenar · {unitTotals.headcount.toLocaleString('pt-BR')} colaboradores no filtro atual
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <div className="relative flex-1 sm:flex-none min-w-[200px]">
                  <Search className="h-3.5 w-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    value={unitSearch}
                    onChange={(e) => setUnitSearch(e.target.value)}
                    placeholder="Buscar unidade ou cidade..."
                    className="w-full h-9 pl-8 pr-3 rounded-lg border border-slate-200 text-xs focus:outline-none focus:border-blue-600"
                  />
                </div>
                <button
                  type="button"
                  onClick={() => setOnlyAttentionUnits((v) => !v)}
                  className={`h-9 px-3 rounded-lg border text-xs font-medium whitespace-nowrap transition-colors ${
                    onlyAttentionUnits
                      ? 'border-amber-300 bg-amber-50 text-amber-800'
                      : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
                  }`}
                >
                  Apenas abaixo de 90%
                </button>
              </div>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-slate-200 bg-slate-50 text-xs font-medium text-slate-500">
                    <th className="py-3 px-4 whitespace-nowrap">
                      <button type="button" onClick={() => toggleSort('unit')} className="hover:text-slate-900">
                        Unidade{renderSortIcon('unit')}
                      </button>
                    </th>
                    <th className="py-3 px-3 whitespace-nowrap">UF / Marca</th>
                    <th className="py-3 px-3 text-right whitespace-nowrap">
                      <button type="button" onClick={() => toggleSort('headcount')} className="hover:text-slate-900">
                        Colab.{renderSortIcon('headcount')}
                      </button>
                    </th>
                    <th className="py-3 px-3 text-right whitespace-nowrap">
                      <button type="button" onClick={() => toggleSort('activeUsersPct')} className="hover:text-slate-900">
                        Ativos{renderSortIcon('activeUsersPct')}
                      </button>
                    </th>
                    <th className="py-3 px-3 text-right whitespace-nowrap">
                      <button type="button" onClick={() => toggleSort('readRate')} className="hover:text-slate-900">
                        Leitura{renderSortIcon('readRate')}
                      </button>
                    </th>
                    <th className="py-3 px-3 text-right whitespace-nowrap">
                      <button type="button" onClick={() => toggleSort('engagementRate')} className="hover:text-slate-900">
                        Engaj.{renderSortIcon('engagementRate')}
                      </button>
                    </th>
                    <th className="py-3 px-3 text-right whitespace-nowrap">
                      <button type="button" onClick={() => toggleSort('mandatoryDocsRate')} className="hover:text-slate-900">
                        Docs{renderSortIcon('mandatoryDocsRate')}
                      </button>
                    </th>
                    <th className="py-3 px-3 text-right whitespace-nowrap">
                      <button type="button" onClick={() => toggleSort('systemsAdoptionPct')} className="hover:text-slate-900">
                        Sistemas{renderSortIcon('systemsAdoptionPct')}
                      </button>
                    </th>
                    <th className="py-3 px-3 text-right whitespace-nowrap">
                      <button type="button" onClick={() => toggleSort('pendingConfirmations')} className="hover:text-slate-900">
                        Pend.{renderSortIcon('pendingConfirmations')}
                      </button>
                    </th>
                    <th className="py-3 px-4 text-right whitespace-nowrap">
                      <button type="button" onClick={() => toggleSort('avgResponseHours')} className="hover:text-slate-900">
                        Tempo méd.{renderSortIcon('avgResponseHours')}
                      </button>
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 text-sm">
                  {sortedUnits.length === 0 ? (
                    <tr>
                      <td colSpan={10} className="py-10 text-center text-sm text-slate-500">
                        Nenhuma unidade encontrada para os filtros selecionados.
                      </td>
                    </tr>
                  ) : (
                    sortedUnits.map((u) => (
                      <tr key={u.id} className="hover:bg-slate-50">
                        <td className="py-2.5 px-4 font-medium text-slate-900 whitespace-nowrap">{u.unit}</td>
                        <td className="py-2.5 px-3 text-xs text-slate-500 whitespace-nowrap">
                          {u.state} · {u.brand}
                        </td>
                        <td className="py-2.5 px-3 text-right font-mono text-xs tabular-nums text-slate-600">{u.headcount}</td>
                        <td className="py-2.5 px-3 text-right font-mono text-xs tabular-nums text-slate-700">{u.activeUsersPct}%</td>
                        <td className={`py-2.5 px-3 text-right font-mono text-xs font-semibold tabular-nums ${u.readRate < 90 ? 'text-amber-700' : 'text-emerald-700'}`}>
                          {u.readRate}%
                        </td>
                        <td className="py-2.5 px-3 text-right font-mono text-xs tabular-nums text-slate-700">{u.engagementRate}%</td>
                        <td className="py-2.5 px-3 text-right font-mono text-xs tabular-nums text-slate-700">{u.mandatoryDocsRate}%</td>
                        <td className="py-2.5 px-3 text-right font-mono text-xs tabular-nums text-slate-700">{u.systemsAdoptionPct}%</td>
                        <td className={`py-2.5 px-3 text-right font-mono text-xs tabular-nums ${u.pendingConfirmations >= 5 ? 'text-amber-700 font-semibold' : 'text-slate-600'}`}>
                          {u.pendingConfirmations}
                        </td>
                        <td className="py-2.5 px-4 text-right font-mono text-xs tabular-nums text-slate-600">
                          {u.avgResponseHours.toFixed(1).replace('.', ',')}h
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </section>
        </div>
      )}

      {/* TAB 3: COMUNICADOS E LEITURA */}
      {activeTab === 'comunicados' && (
        <div className="space-y-6">
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            {[
              { label: 'Visualizações totais', value: totalViews.toLocaleString('pt-BR') },
              { label: 'Curtidas', value: totalLikes.toLocaleString('pt-BR') },
              { label: 'Comentários', value: totalComments.toLocaleString('pt-BR') },
              { label: 'Compartilhamentos', value: totalShares.toLocaleString('pt-BR') },
            ].map((item) => (
              <div key={item.label} className="bg-white border border-slate-200 rounded-xl p-5">
                <p className="text-xs font-medium text-slate-500">{item.label}</p>
                <p className="font-display text-3xl font-bold text-slate-900 mt-1 tabular-nums">
                  {item.value}
                </p>
              </div>
            ))}
          </div>

          <section className="bg-white border border-slate-200 rounded-xl overflow-hidden">
            <div className="px-5 py-4 border-b border-slate-100 flex flex-col lg:flex-row lg:items-center justify-between gap-3">
              <div>
                <h2 className="font-display text-base font-semibold text-slate-900">
                  Desempenho por publicação ({filteredPublications.length})
                </h2>
                <p className="text-xs text-slate-500 mt-0.5">
                  Alcance, engajamento e lista auditável de confirmações de leitura
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <div className="relative flex-1 sm:flex-none min-w-[190px]">
                  <Search className="h-3.5 w-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    value={pubSearch}
                    onChange={(e) => setPubSearch(e.target.value)}
                    placeholder="Buscar título ou categoria..."
                    className="w-full h-9 pl-8 pr-3 rounded-lg border border-slate-200 text-xs focus:outline-none focus:border-blue-600"
                  />
                </div>
                <select
                  aria-label="Filtrar por canal"
                  value={pubKindFilter}
                  onChange={(e) => setPubKindFilter(e.target.value as 'todos' | 'mural' | 'social')}
                  className="h-9 px-3 rounded-lg border border-slate-200 bg-white text-xs text-slate-700"
                >
                  <option value="todos">Todos os canais</option>
                  <option value="mural">Mural oficial</option>
                  <option value="social">Rede social</option>
                </select>
                <select
                  aria-label="Filtrar por prioridade"
                  value={pubPriorityFilter}
                  onChange={(e) => setPubPriorityFilter(e.target.value as 'todas' | 'urgente' | 'alta' | 'normal')}
                  className="h-9 px-3 rounded-lg border border-slate-200 bg-white text-xs text-slate-700"
                >
                  <option value="todas">Todas prioridades</option>
                  <option value="urgente">Urgente</option>
                  <option value="alta">Alta</option>
                  <option value="normal">Normal</option>
                </select>
              </div>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-slate-200 bg-slate-50 text-xs font-medium text-slate-500">
                    <th className="py-3 px-4">Publicação</th>
                    <th className="py-3 px-3 whitespace-nowrap">Canal / Prior.</th>
                    <th className="py-3 px-3 text-right whitespace-nowrap">Views</th>
                    <th className="py-3 px-3 text-right whitespace-nowrap">Curtidas</th>
                    <th className="py-3 px-3 text-right whitespace-nowrap">Coment.</th>
                    <th className="py-3 px-3 text-right whitespace-nowrap">Comp.</th>
                    <th className="py-3 px-3 text-right whitespace-nowrap">Engaj.</th>
                    <th className="py-3 px-4 text-right whitespace-nowrap">Confirmações</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 text-sm">
                  {filteredPublications.map((p) => {
                    const engPct =
                      p.views > 0
                        ? (((p.likes + p.comments.length + p.shares) / p.views) * 100).toFixed(1)
                        : '0.0';
                    return (
                      <tr key={p.id} className="hover:bg-slate-50">
                        <td className="py-3 px-4 max-w-sm">
                          <p className="font-medium text-slate-900 truncate">{p.title}</p>
                          <p className="text-[11px] text-slate-500 truncate">
                            {p.category} · {p.publishedAt.split('-').reverse().join('/')}
                          </p>
                        </td>
                        <td className="py-3 px-3 text-xs text-slate-600 whitespace-nowrap">
                          {p.kind === 'mural' ? 'Mural' : 'Social'} ·{' '}
                          <span className={p.priority === 'urgente' ? 'text-rose-700 font-medium' : ''}>
                            {p.priority}
                          </span>
                        </td>
                        <td className="py-3 px-3 text-right font-mono text-xs tabular-nums text-slate-700">{p.views}</td>
                        <td className="py-3 px-3 text-right font-mono text-xs tabular-nums text-slate-600">{p.likes}</td>
                        <td className="py-3 px-3 text-right font-mono text-xs tabular-nums text-slate-600">{p.comments.length}</td>
                        <td className="py-3 px-3 text-right font-mono text-xs tabular-nums text-slate-600">{p.shares}</td>
                        <td className="py-3 px-3 text-right font-mono text-xs font-semibold tabular-nums text-slate-800">{engPct}%</td>
                        <td className="py-3 px-4 text-right font-mono text-xs tabular-nums text-slate-800 whitespace-nowrap">
                          {p.requiresReadConfirmation ? (
                            <button
                              type="button"
                              onClick={() =>
                                setModalTarget({
                                  title: p.title,
                                  subtitle: `${p.category} · Publicado em ${p.publishedAt.split('-').reverse().join('/')}`,
                                  confirmedByIds: p.confirmedByIds,
                                })
                              }
                              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md text-xs font-medium text-blue-700 hover:bg-blue-50 transition-colors"
                            >
                              <CheckCircle2 className="h-3.5 w-3.5" />
                              <span>{p.confirmedByIds.length} · Ver lista</span>
                            </button>
                          ) : (
                            '—'
                          )}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </section>

          {/* Mandatory Documents Compliance */}
          <section className="bg-white border border-slate-200 rounded-xl overflow-hidden">
            <div className="px-5 py-4 border-b border-slate-100">
              <h2 className="font-display text-base font-semibold text-slate-900">
                Conformidade de documentos obrigatórios ({mandatoryDocs.length})
              </h2>
              <p className="text-xs text-slate-500 mt-0.5">
                Acompanhamento de downloads e ciência formal do colaborador
              </p>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-slate-200 bg-slate-50 text-xs font-medium text-slate-500">
                    <th className="py-3 px-4">Documento</th>
                    <th className="py-3 px-3 whitespace-nowrap">Versão</th>
                    <th className="py-3 px-3 text-right whitespace-nowrap">Downloads</th>
                    <th className="py-3 px-4 text-right whitespace-nowrap">Confirmações</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 text-sm">
                  {mandatoryDocs.map((doc) => (
                    <tr key={doc.id} className="hover:bg-slate-50">
                      <td className="py-3 px-4">
                        <p className="font-medium text-slate-900">{doc.title}</p>
                        <p className="text-[11px] text-slate-500">
                          {doc.category} · Atualizado em {doc.updatedAt.split('-').reverse().join('/')}
                        </p>
                      </td>
                      <td className="py-3 px-3 font-mono text-xs text-slate-600 whitespace-nowrap">{doc.version}</td>
                      <td className="py-3 px-3 text-right font-mono text-xs tabular-nums text-slate-700">{doc.downloads}</td>
                      <td className="py-3 px-4 text-right whitespace-nowrap">
                        <button
                          type="button"
                          onClick={() =>
                            setModalTarget({
                              title: doc.title,
                              subtitle: `${doc.category} · Versão ${doc.version}`,
                              confirmedByIds: doc.confirmedByIds,
                            })
                          }
                          className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md text-xs font-medium text-blue-700 hover:bg-blue-50 transition-colors"
                        >
                          <CheckCircle2 className="h-3.5 w-3.5" />
                          <span>{doc.confirmedByIds.length} · Ver lista</span>
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>
        </div>
      )}

      {/* TAB 4: PESSOAS, EVENTOS E SISTEMAS */}
      {activeTab === 'pessoas_sistemas' && (
        <div className="space-y-6">
          {/* DP People Snapshot */}
          <div className="grid grid-cols-2 md:grid-cols-3 xl:grid-cols-6 gap-4">
            {[
              { label: 'Ativos no diretório', value: roleCounts.total },
              { label: 'Colaboradores', value: roleCounts.colaborador },
              { label: 'Gestores de setor', value: roleCounts.gestor },
              { label: 'Equipe DP / Admin', value: roleCounts.analista_dp + roleCounts.administrador },
              { label: 'Em experiência', value: roleCounts.probation },
              { label: 'Férias programadas', value: roleCounts.upcomingVacation },
            ].map((item) => (
              <div key={item.label} className="bg-white border border-slate-200 rounded-xl p-4">
                <p className="text-xs font-medium text-slate-500">{item.label}</p>
                <p className="font-display text-2xl font-bold text-slate-900 mt-1 tabular-nums">{item.value}</p>
              </div>
            ))}
          </div>

          <div className="grid grid-cols-1 xl:grid-cols-12 gap-6">
            {/* Systems Adoption Table */}
            <section className="xl:col-span-7 bg-white border border-slate-200 rounded-xl overflow-hidden min-w-0">
              <div className="px-5 py-4 border-b border-slate-100">
                <h2 className="font-display text-base font-semibold text-slate-900">
                  Adoção de sistemas corporativos
                </h2>
                <p className="text-xs text-slate-500 mt-0.5">
                  {totalSystemClicks.toLocaleString('pt-BR')} acessos acumulados · {systems.filter((s) => s.ssoEnabled).length}/{systems.length} integrados via SSO
                </p>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="border-b border-slate-200 bg-slate-50 text-xs font-medium text-slate-500">
                      <th className="py-3 px-4">Sistema</th>
                      <th className="py-3 px-3 whitespace-nowrap">Categoria</th>
                      <th className="py-3 px-3 whitespace-nowrap">Autenticação</th>
                      <th className="py-3 px-3 text-right whitespace-nowrap">Acessos</th>
                      <th className="py-3 px-4 text-right whitespace-nowrap">Participação</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 text-sm">
                    {sortedSystems.map((sys) => {
                      const share = totalSystemClicks > 0 ? ((sys.clicks / totalSystemClicks) * 100).toFixed(1) : '0.0';
                      return (
                        <tr key={sys.id} className="hover:bg-slate-50">
                          <td className="py-2.5 px-4 font-medium text-slate-900 whitespace-nowrap">{sys.name}</td>
                          <td className="py-2.5 px-3 text-xs text-slate-500 whitespace-nowrap">{sys.category}</td>
                          <td className={`py-2.5 px-3 text-xs whitespace-nowrap ${sys.ssoEnabled ? 'text-emerald-700 font-medium' : 'text-slate-500'}`}>
                            {sys.ssoEnabled ? 'SSO ativo' : 'Login externo'}
                          </td>
                          <td className="py-2.5 px-3 text-right font-mono text-xs tabular-nums text-slate-800">{sys.clicks}</td>
                          <td className="py-2.5 px-4 text-right font-mono text-xs tabular-nums text-slate-600">{share}%</td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </section>

            {/* Top Documents */}
            <section className="xl:col-span-5 bg-white border border-slate-200 rounded-xl p-5 min-w-0">
              <h2 className="font-display text-base font-semibold text-slate-900">
                Documentos mais baixados
              </h2>
              <p className="text-xs text-slate-500 mt-0.5 mb-4">
                {totalDocDownloads.toLocaleString('pt-BR')} downloads acumulados na biblioteca
              </p>
              <div className="divide-y divide-slate-100">
                {sortedDocs.slice(0, 7).map((doc) => (
                  <div key={doc.id} className="py-2.5 first:pt-0 last:pb-0 flex items-center justify-between gap-3 text-xs">
                    <div className="min-w-0">
                      <p className="font-medium text-slate-900 truncate">{doc.title}</p>
                      <p className="text-[11px] text-slate-500">
                        {doc.category} · {doc.version} · {doc.format}
                      </p>
                    </div>
                    <span className="font-mono tabular-nums text-slate-700 shrink-0">
                      {doc.downloads}
                    </span>
                  </div>
                ))}
              </div>
            </section>
          </div>

          <div className="grid grid-cols-1 xl:grid-cols-12 gap-6">
            {/* Campaigns & Polls */}
            <section className="xl:col-span-7 bg-white border border-slate-200 rounded-xl p-5 min-w-0">
              <h2 className="font-display text-base font-semibold text-slate-900">
                Resultados de campanhas, enquetes e sorteios
              </h2>
              <p className="text-xs text-slate-500 mt-0.5 mb-4">
                Participação consolidada das ações internas
              </p>
              <div className="divide-y divide-slate-100">
                {campaigns.map((camp) => {
                  const topOption = camp.options
                    ? [...camp.options].sort((a, b) => b.votes - a.votes)[0]
                    : null;
                  return (
                    <div key={camp.id} className="py-3.5 first:pt-0 last:pb-0 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                      <div className="min-w-0">
                        <p className="text-xs font-medium text-slate-900">{camp.title}</p>
                        <p className="text-[11px] text-slate-500 mt-0.5">
                          {camp.kind} · {camp.status === 'ativa' ? 'Ativa' : camp.status === 'encerrada' ? 'Encerrada' : 'Agendada'} · {camp.startDate} a {camp.endDate}
                          {topOption ? ` · Líder: ${topOption.label} (${topOption.votes} votos)` : ''}
                        </p>
                      </div>
                      <span className="font-mono text-xs font-semibold tabular-nums text-slate-800 shrink-0">
                        {camp.participantsCount.toLocaleString('pt-BR')} part.
                      </span>
                    </div>
                  );
                })}
              </div>
            </section>

            {/* Events & Rooms Occupancy */}
            <section className="xl:col-span-5 bg-white border border-slate-200 rounded-xl p-5 min-w-0 space-y-5">
              <div>
                <h2 className="font-display text-base font-semibold text-slate-900">
                  Eventos corporativos e salas
                </h2>
                <p className="text-xs text-slate-500 mt-0.5">
                  Confirmações de presença e ocupação de espaços
                </p>
              </div>
              <div className="divide-y divide-slate-100">
                {events.map((ev) => (
                  <div key={ev.id} className="py-2 first:pt-0 last:pb-0 flex items-center justify-between gap-3 text-xs">
                    <div className="min-w-0">
                      <p className="font-medium text-slate-900 truncate">{ev.title}</p>
                      <p className="text-[11px] text-slate-500 truncate">
                        {ev.date.split('-').reverse().join('/')} · {ev.category} · {ev.unit}
                      </p>
                    </div>
                    <span className="font-mono tabular-nums text-slate-700 shrink-0">
                      {ev.attendeesCount} conf.
                    </span>
                  </div>
                ))}
              </div>
              <div className="pt-4 border-t border-slate-100">
                <p className="text-xs font-semibold text-slate-700 mb-2">
                  Salas monitoradas ({MEETING_ROOMS.length}) · {reservations.length} reserva(s)
                </p>
                <div className="divide-y divide-slate-100">
                  {MEETING_ROOMS.map((room) => {
                    const count = reservations.filter((r) => r.roomId === room.id).length;
                    return (
                      <div key={room.id} className="py-2 first:pt-0 last:pb-0 flex items-center justify-between gap-2 text-xs">
                        <span className="text-slate-700 truncate">{room.name}</span>
                        <span className="font-mono text-[11px] tabular-nums text-slate-500 shrink-0">
                          {room.capacity} lug. · {count} res.
                        </span>
                      </div>
                    );
                  })}
                </div>
              </div>
            </section>
          </div>
        </div>
      )}

      <ReadConfirmationsModal
        open={!!modalTarget}
        onClose={() => setModalTarget(null)}
        title={modalTarget?.title || ''}
        subtitle={modalTarget?.subtitle}
        confirmedByIds={modalTarget?.confirmedByIds || []}
      />
    </div>
  );
};
