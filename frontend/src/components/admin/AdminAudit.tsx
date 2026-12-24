import React, { useMemo, useState } from 'react';
import {
  Eye,
  FilterX,
  History,
  Search,
  ShieldCheck,
  UserCheck,
} from 'lucide-react';
import { useIntranet } from '../../context/IntranetContext';
import { AuditAction, AuditLogEntry, AuditModule, UserRole } from '../../types/intranet';
import { Avatar } from '../shared/Avatar';
import { Modal } from '../shared/Modal';
import { PaginationBar } from '../shared/PaginationBar';

const MODULE_LABELS: Record<AuditModule, string> = {
  publicacoes: 'Publicações',
  documentos: 'Documentos',
  campanhas: 'Campanhas e Concursos',
  topicos: 'Tópicos da Rede Social',
  eventos: 'Eventos',
  feriados: 'Feriados e Pontos Facult.',
  salas: 'Reservas de Salas',
  colaboradores: 'Colaboradores',
  banners: 'Banners',
  personalizacao: 'Personalização do Portal',
  sistemas: 'Sistemas e Atalhos',
  configuracoes: 'Configurações Gerais',
  aprovacoes: 'Aprovações',
};

const ACTION_META: Record<AuditAction, { label: string; badgeClass: string }> = {
  criar: { label: 'Criação', badgeClass: 'bg-emerald-50 text-emerald-700 border-emerald-200' },
  publicar: { label: 'Publicação', badgeClass: 'bg-emerald-50 text-emerald-700 border-emerald-200' },
  aprovar: { label: 'Aprovação', badgeClass: 'bg-emerald-50 text-emerald-700 border-emerald-200' },
  vencedor: { label: 'Vencedor', badgeClass: 'bg-amber-50 text-amber-800 border-amber-200' },
  editar: { label: 'Edição', badgeClass: 'bg-slate-100 text-slate-700 border-slate-200' },
  configuracao: { label: 'Configuração', badgeClass: 'bg-slate-100 text-slate-800 border-slate-300' },
  status: { label: 'Status', badgeClass: 'bg-slate-100 text-slate-700 border-slate-200' },
  reabrir: { label: 'Reabertura', badgeClass: 'bg-amber-50 text-amber-700 border-amber-200' },
  encerrar: { label: 'Encerramento', badgeClass: 'bg-amber-50 text-amber-800 border-amber-200' },
  rejeitar: { label: 'Devolução', badgeClass: 'bg-rose-50 text-rose-700 border-rose-200' },
  excluir: { label: 'Exclusão', badgeClass: 'bg-rose-50 text-rose-700 border-rose-200' },
};

const ROLE_LABELS: Record<UserRole, string> = {
  administrador: 'Gestor DP (Admin)',
  analista_dp: 'Analista de DP',
  gestor: 'Gestor de setor',
  colaborador: 'Colaborador',
};

const PAGE_SIZE = 10;

export const AdminAudit: React.FC = () => {
  const { auditLogs, getEmployeeById } = useIntranet();

  const [search, setSearch] = useState('');
  const [roleFilter, setRoleFilter] = useState<'todos' | UserRole>('todos');
  const [moduleFilter, setModuleFilter] = useState<'todos' | AuditModule>('todos');
  const [actionFilter, setActionFilter] = useState<'todos' | AuditAction>('todos');
  const [actorFilter, setActorFilter] = useState<string>('todos');
  const [page, setPage] = useState(1);
  const [selectedLog, setSelectedLog] = useState<AuditLogEntry | null>(null);

  const uniqueActors = useMemo(() => {
    const map = new Map<string, string>();
    auditLogs.forEach((log) => map.set(log.actorId, log.actorName));
    return Array.from(map.entries()).map(([id, name]) => ({ id, name }));
  }, [auditLogs]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return auditLogs.filter((log) => {
      if (roleFilter !== 'todos' && log.actorRole !== roleFilter) return false;
      if (moduleFilter !== 'todos' && log.module !== moduleFilter) return false;
      if (actionFilter !== 'todos' && log.action !== actionFilter) return false;
      if (actorFilter !== 'todos' && log.actorId !== actorFilter) return false;
      if (q) {
        const hay = `${log.actorName} ${log.targetLabel} ${log.summary} ${log.details || ''} ${MODULE_LABELS[log.module]}`.toLowerCase();
        return hay.includes(q);
      }
      return true;
    });
  }, [auditLogs, roleFilter, moduleFilter, actionFilter, actorFilter, search]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const safePage = Math.min(page, totalPages);
  const pageItems = filtered.slice((safePage - 1) * PAGE_SIZE, safePage * PAGE_SIZE);

  const hasFilters =
    search.trim() !== '' ||
    roleFilter !== 'todos' ||
    moduleFilter !== 'todos' ||
    actionFilter !== 'todos' ||
    actorFilter !== 'todos';

  const resetFilters = () => {
    setSearch('');
    setRoleFilter('todos');
    setModuleFilter('todos');
    setActionFilter('todos');
    setActorFilter('todos');
    setPage(1);
  };

  const todayCount = auditLogs.filter((l) => l.timestamp.startsWith('2026-12-22')).length;
  const analystCount = auditLogs.filter((l) => l.actorRole === 'analista_dp').length;
  const adminCount = auditLogs.filter((l) => l.actorRole === 'administrador').length;

  const formatTimestamp = (ts: string) => {
    const [datePart, timePart] = ts.split(' ');
    if (!datePart) return ts;
    const [y, m, d] = datePart.split('-');
    return `${d}/${m}/${y}${timePart ? ` às ${timePart}` : ''}`;
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="bg-white border border-slate-200 rounded-2xl p-5 sm:p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-bold text-slate-900 tracking-tight">
            Auditoria de ações administrativas
          </h1>
          <p className="text-sm text-slate-600 mt-1">
            Registro completo de toda movimentação realizada no painel por administradores e analistas de DP.
          </p>
        </div>
        <div className="flex items-center gap-2 text-xs text-slate-600 bg-slate-50 border border-slate-200 rounded-xl px-3.5 py-2 shrink-0">
          <ShieldCheck className="h-4 w-4 text-slate-700" />
          <span className="font-medium">Registro contínuo em sessão</span>
        </div>
      </div>

      {/* KPI Strip — neutral white cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white border border-slate-200 rounded-xl p-4">
          <div className="flex items-center justify-between text-xs text-slate-500 font-medium">
            <span>Total de registros</span>
            <History className="h-4 w-4 text-slate-400" />
          </div>
          <p className="font-display text-2xl font-bold text-slate-900 mt-1 tabular-nums">
            {auditLogs.length}
          </p>
        </div>
        <div className="bg-white border border-slate-200 rounded-xl p-4">
          <div className="flex items-center justify-between text-xs text-slate-500 font-medium">
            <span>Movimentações hoje</span>
            <ShieldCheck className="h-4 w-4 text-slate-400" />
          </div>
          <p className="font-display text-2xl font-bold text-slate-900 mt-1 tabular-nums">
            {todayCount}
          </p>
        </div>
        <div className="bg-white border border-slate-200 rounded-xl p-4">
          <div className="flex items-center justify-between text-xs text-slate-500 font-medium">
            <span>Analista de DP</span>
            <UserCheck className="h-4 w-4 text-slate-400" />
          </div>
          <p className="font-display text-2xl font-bold text-slate-900 mt-1 tabular-nums">
            {analystCount}
          </p>
        </div>
        <div className="bg-white border border-slate-200 rounded-xl p-4">
          <div className="flex items-center justify-between text-xs text-slate-500 font-medium">
            <span>Gestor DP (Admin)</span>
            <UserCheck className="h-4 w-4 text-slate-400" />
          </div>
          <p className="font-display text-2xl font-bold text-slate-900 mt-1 tabular-nums">
            {adminCount}
          </p>
        </div>
      </div>

      {/* Filters & Table */}
      <section className="bg-white border border-slate-200 rounded-2xl overflow-hidden">
        <div className="p-4 border-b border-slate-200 bg-slate-50/70 space-y-3">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-12 gap-2.5">
            <div className="lg:col-span-4 relative">
              <Search className="h-4 w-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={search}
                onChange={(e) => {
                  setSearch(e.target.value);
                  setPage(1);
                }}
                placeholder="Buscar por usuário, item ou resumo..."
                className="w-full h-9 pl-9 pr-3 rounded-lg border border-slate-300 bg-white text-xs text-slate-800 placeholder:text-slate-400 focus:outline-none focus:border-slate-500"
              />
            </div>

            <select
              value={roleFilter}
              onChange={(e) => {
                setRoleFilter(e.target.value as 'todos' | UserRole);
                setPage(1);
              }}
              className="lg:col-span-2 h-9 px-2.5 rounded-lg border border-slate-300 bg-white text-xs text-slate-700"
            >
              <option value="todos">Todos os perfis</option>
              <option value="analista_dp">Analista de DP</option>
              <option value="administrador">Gestor DP (Admin)</option>
              <option value="gestor">Gestor de setor</option>
              <option value="colaborador">Colaborador</option>
            </select>

            <select
              value={actorFilter}
              onChange={(e) => {
                setActorFilter(e.target.value);
                setPage(1);
              }}
              className="lg:col-span-2 h-9 px-2.5 rounded-lg border border-slate-300 bg-white text-xs text-slate-700"
            >
              <option value="todos">Todos os usuários</option>
              {uniqueActors.map((a) => (
                <option key={a.id} value={a.id}>
                  {a.name}
                </option>
              ))}
            </select>

            <select
              value={moduleFilter}
              onChange={(e) => {
                setModuleFilter(e.target.value as 'todos' | AuditModule);
                setPage(1);
              }}
              className="lg:col-span-2 h-9 px-2.5 rounded-lg border border-slate-300 bg-white text-xs text-slate-700"
            >
              <option value="todos">Todos os módulos</option>
              {(Object.keys(MODULE_LABELS) as AuditModule[]).map((m) => (
                <option key={m} value={m}>
                  {MODULE_LABELS[m]}
                </option>
              ))}
            </select>

            <select
              value={actionFilter}
              onChange={(e) => {
                setActionFilter(e.target.value as 'todos' | AuditAction);
                setPage(1);
              }}
              className="lg:col-span-2 h-9 px-2.5 rounded-lg border border-slate-300 bg-white text-xs text-slate-700"
            >
              <option value="todos">Todas as ações</option>
              {(Object.keys(ACTION_META) as AuditAction[]).map((a) => (
                <option key={a} value={a}>
                  {ACTION_META[a].label}
                </option>
              ))}
            </select>
          </div>

          {hasFilters && (
            <div className="flex items-center justify-between text-xs text-slate-600">
              <span>
                Exibindo <strong className="text-slate-900 tabular-nums">{filtered.length}</strong> de{' '}
                <strong className="text-slate-900 tabular-nums">{auditLogs.length}</strong> movimentações
              </span>
              <button
                type="button"
                onClick={resetFilters}
                className="inline-flex items-center gap-1 font-medium text-slate-700 hover:text-slate-950 underline"
              >
                <FilterX className="h-3.5 w-3.5" />
                <span>Limpar filtros</span>
              </button>
            </div>
          )}
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="text-xs border-b border-slate-200 bg-slate-50 text-slate-600">
                <th className="py-3 px-4 whitespace-nowrap">Data / Hora</th>
                <th className="py-3 px-4 whitespace-nowrap">Usuário / Perfil</th>
                <th className="py-3 px-4 whitespace-nowrap">Módulo</th>
                <th className="py-3 px-4 whitespace-nowrap">Ação</th>
                <th className="py-3 px-4">Item afetado e resumo</th>
                <th className="py-3 px-4 text-right whitespace-nowrap">Detalhes</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-sm">
              {pageItems.length === 0 ? (
                <tr>
                  <td colSpan={6} className="py-12 px-4 text-center text-sm text-slate-500">
                    Nenhuma movimentação encontrada para os filtros selecionados.
                  </td>
                </tr>
              ) : (
                pageItems.map((log) => {
                  const actor = getEmployeeById(log.actorId);
                  const actionMeta = ACTION_META[log.action];
                  return (
                    <tr key={log.id} className="hover:bg-slate-50 transition-colors">
                      <td className="py-3.5 px-4 text-xs text-slate-600 tabular-nums whitespace-nowrap align-top">
                        {formatTimestamp(log.timestamp)}
                      </td>
                      <td className="py-3.5 px-4 whitespace-nowrap align-top">
                        <div className="flex items-center gap-2.5">
                          <Avatar employee={actor} size="xs" />
                          <div className="leading-tight">
                            <p className="text-xs font-semibold text-slate-900">{log.actorName}</p>
                            <p className="text-[11px] text-slate-500">
                              {ROLE_LABELS[log.actorRole] || log.actorRole}
                            </p>
                          </div>
                        </div>
                      </td>
                      <td className="py-3.5 px-4 text-xs font-medium text-slate-700 whitespace-nowrap align-top">
                        {MODULE_LABELS[log.module]}
                      </td>
                      <td className="py-3.5 px-4 whitespace-nowrap align-top">
                        <span
                          className={`inline-flex px-2 py-0.5 rounded-md border text-[11px] font-semibold ${actionMeta.badgeClass}`}
                        >
                          {actionMeta.label}
                        </span>
                      </td>
                      <td className="py-3.5 px-4 align-top max-w-md">
                        <p className="text-xs font-semibold text-slate-900 truncate">
                          {log.targetLabel}
                        </p>
                        <p className="text-xs text-slate-600 mt-0.5 line-clamp-2">
                          {log.summary}
                        </p>
                      </td>
                      <td className="py-3.5 px-4 text-right whitespace-nowrap align-top">
                        <button
                          type="button"
                          onClick={() => setSelectedLog(log)}
                          className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-slate-200 bg-white text-xs font-medium text-slate-700 hover:bg-slate-100 transition-colors"
                        >
                          <Eye className="h-3.5 w-3.5" />
                          <span>Ver</span>
                        </button>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>

        <div className="px-4 pb-4 pt-2 border-t border-slate-100">
          <PaginationBar
            currentPage={safePage}
            pageSize={PAGE_SIZE}
            totalItems={filtered.length}
            onPageChange={setPage}
            itemLabel="registros"
          />
        </div>
      </section>

      {/* Log Detail Modal */}
      <Modal
        open={!!selectedLog}
        onClose={() => setSelectedLog(null)}
        title="Detalhes da movimentação"
        subtitle={selectedLog ? `${MODULE_LABELS[selectedLog.module]} · ${formatTimestamp(selectedLog.timestamp)}` : undefined}
        maxWidthClass="max-w-lg"
        footer={
          <button
            type="button"
            onClick={() => setSelectedLog(null)}
            className="px-4 py-2 rounded-lg border border-slate-300 bg-white text-xs font-medium text-slate-700 hover:bg-slate-50"
          >
            Fechar
          </button>
        }
      >
        {selectedLog && (
          <div className="space-y-4 text-sm">
            <div className="flex items-center justify-between gap-3 p-3.5 rounded-xl bg-slate-50 border border-slate-200">
              <div className="flex items-center gap-3 min-w-0">
                <Avatar employee={getEmployeeById(selectedLog.actorId)} size="sm" />
                <div className="min-w-0">
                  <p className="text-xs font-semibold text-slate-900 truncate">
                    {selectedLog.actorName}
                  </p>
                  <p className="text-[11px] text-slate-500">
                    {ROLE_LABELS[selectedLog.actorRole] || selectedLog.actorRole}
                  </p>
                </div>
              </div>
              <span
                className={`px-2.5 py-1 rounded-md border text-[11px] font-semibold shrink-0 ${
                  ACTION_META[selectedLog.action].badgeClass
                }`}
              >
                {ACTION_META[selectedLog.action].label}
              </span>
            </div>

            <div className="space-y-1">
              <p className="text-[11px] font-semibold uppercase tracking-wide text-slate-500">
                Item afetado
              </p>
              <p className="text-sm font-semibold text-slate-900">{selectedLog.targetLabel}</p>
            </div>

            <div className="space-y-1">
              <p className="text-[11px] font-semibold uppercase tracking-wide text-slate-500">
                Resumo da ação
              </p>
              <p className="text-sm text-slate-700 leading-relaxed">{selectedLog.summary}</p>
            </div>

            {selectedLog.details && (
              <div className="space-y-1">
                <p className="text-[11px] font-semibold uppercase tracking-wide text-slate-500">
                  Informações complementares
                </p>
                <p className="text-xs text-slate-600 bg-slate-50 border border-slate-200 rounded-lg p-3 leading-relaxed">
                  {selectedLog.details}
                </p>
              </div>
            )}

            <div className="pt-3 border-t border-slate-100 flex items-center justify-between text-[11px] text-slate-500">
              <span>ID do registro: <strong className="font-mono text-slate-700">{selectedLog.id}</strong></span>
              <span>Módulo: <strong className="text-slate-700">{MODULE_LABELS[selectedLog.module]}</strong></span>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
};
