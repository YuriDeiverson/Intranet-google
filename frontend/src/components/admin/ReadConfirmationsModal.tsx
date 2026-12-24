import React, { useState } from 'react';
import { CheckCircle2, Clock, Download, Search, User } from 'lucide-react';
import { useIntranet } from '../../context/IntranetContext';
import { Modal } from '../shared/Modal';
import { Avatar } from '../shared/Avatar';
import { PaginationBar } from '../shared/PaginationBar';

interface ReadConfirmationsModalProps {
  open: boolean;
  onClose: () => void;
  title: string;
  subtitle?: string;
  confirmedByIds: string[];
  targetEmployeeIds?: string[];
}

export const ReadConfirmationsModal: React.FC<ReadConfirmationsModalProps> = ({
  open,
  onClose,
  title,
  subtitle,
  confirmedByIds,
  targetEmployeeIds,
}) => {
  const { employees, portalConfig, openEmployeeProfile, pushToast } = useIntranet();
  const [tab, setTab] = useState<'confirmados' | 'pendentes'>('confirmados');
  const [unitFilter, setUnitFilter] = useState('Todas');
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);

  const audience = employees.filter(
    (e) =>
      e.active &&
      !e.isInstitutional &&
      (!targetEmployeeIds || targetEmployeeIds.includes(e.id)) &&
      (unitFilter === 'Todas' || e.unit === unitFilter)
  );
  const confirmedList = audience.filter((e) => confirmedByIds.includes(e.id));
  const pendingList = audience.filter((e) => !confirmedByIds.includes(e.id));
  const pct = audience.length > 0 ? Math.round((confirmedList.length / audience.length) * 100) : 0;

  const baseList = tab === 'confirmados' ? confirmedList : pendingList;
  const q = search.trim().toLowerCase();
  const displayed = q
    ? baseList.filter(
        (e) =>
          e.name.toLowerCase().includes(q) ||
          e.role.toLowerCase().includes(q) ||
          e.unit.toLowerCase().includes(q)
      )
    : baseList;

  const handleExportCsv = () => {
    const escape = (val: string) => `"${String(val ?? '').replace(/"/g, '""')}"`;
    const header = ['Nome', 'Cargo', 'Unidade', 'Departamento', 'E-mail', 'Status'];
    const rows = audience.map((emp) => [
      emp.name,
      emp.role,
      emp.unit,
      emp.department,
      emp.email,
      confirmedByIds.includes(emp.id) ? 'Confirmado' : 'Pendente',
    ]);
    const csv = '\uFEFF' + [header, ...rows].map((r) => r.map(escape).join(';')).join('\r\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    const slug = unitFilter === 'Todas' ? 'todas_unidades' : unitFilter.toLowerCase().replace(/[^a-z0-9]+/g, '_');
    a.href = url;
    a.download = `confirmacoes_leitura_${slug}_${pct}pct.csv`;
    a.click();
    URL.revokeObjectURL(url);
    pushToast(
      'CSV exportado com sucesso',
      `${audience.length} colaborador(es) exportados em formato compatível com Excel.`
    );
  };

  const pageSize = 10;
  const totalPages = Math.max(1, Math.ceil(displayed.length / pageSize));
  const safePage = Math.min(page, totalPages);
  const paged = displayed.slice((safePage - 1) * pageSize, safePage * pageSize);

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Confirmações de leitura"
      subtitle={title}
      maxWidthClass="max-w-xl"
      footer={
        <>
          <button
            type="button"
            onClick={handleExportCsv}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-slate-200 bg-white text-xs font-medium text-slate-700 hover:bg-slate-50"
          >
            <Download className="h-3.5 w-3.5" />
            <span>Exportar CSV / Excel</span>
          </button>
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 rounded-lg text-xs font-semibold text-white"
            style={{ backgroundColor: portalConfig.accentColor }}
          >
            Fechar
          </button>
        </>
      }
    >
      <div className="space-y-4">
        {subtitle && <p className="text-xs text-slate-500 -mt-1">{subtitle}</p>}

        {/* Progress Summary */}
        <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-2">
          <div className="flex items-center justify-between text-xs">
            <span className="font-medium text-slate-700 tabular-nums">
              {confirmedList.length} de {audience.length} colaboradores confirmaram
            </span>
            <span className="font-mono font-semibold text-slate-900 tabular-nums">{pct}%</span>
          </div>
          <div className="h-2 rounded-full bg-slate-200 overflow-hidden">
            <div
              className="h-full rounded-full transition-all duration-300"
              style={{ width: `${pct}%`, backgroundColor: portalConfig.accentColor }}
            />
          </div>
        </div>

        {/* Unit filter + Tabs & Search */}
        <div className="space-y-2.5">
          <select
            value={unitFilter}
            onChange={(e) => {
              setUnitFilter(e.target.value);
              setPage(1);
            }}
            aria-label="Filtrar confirmações por unidade"
            className="w-full h-8 px-2.5 rounded-lg border border-slate-200 bg-slate-50 text-xs text-slate-700 focus:outline-none focus:bg-white focus:border-blue-600"
          >
            <option value="Todas">Todas as unidades ({portalConfig.units.length})</option>
            {portalConfig.units.map((u) => (
              <option key={u} value={u}>
                {u}
              </option>
            ))}
          </select>

          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
            <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-lg self-start">
              <button
                type="button"
                onClick={() => {
                  setTab('confirmados');
                  setPage(1);
                }}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-medium transition-colors whitespace-nowrap ${
                  tab === 'confirmados' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600'
                }`}
              >
                <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600" />
                <span className="tabular-nums">Confirmaram ({confirmedList.length})</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  setTab('pendentes');
                  setPage(1);
                }}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-medium transition-colors whitespace-nowrap ${
                  tab === 'pendentes' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600'
                }`}
              >
                <Clock className="h-3.5 w-3.5 text-amber-600" />
                <span className="tabular-nums">Pendentes ({pendingList.length})</span>
              </button>
            </div>

            <div className="relative flex-1 sm:max-w-[200px]">
              <Search className="h-3.5 w-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="search"
                value={search}
                onChange={(e) => {
                  setSearch(e.target.value);
                  setPage(1);
                }}
                placeholder="Buscar pessoa..."
                className="w-full h-8 pl-8 pr-2.5 rounded-lg border border-slate-200 text-xs focus:outline-none focus:border-blue-600"
              />
            </div>
          </div>
        </div>

        {/* Employee List */}
        {displayed.length === 0 ? (
          <div className="py-8 text-center text-sm text-slate-500 border border-slate-100 rounded-xl">
            {q
              ? 'Nenhum colaborador encontrado para este filtro.'
              : tab === 'confirmados'
              ? 'Nenhuma confirmação registrada ainda.'
              : 'Todos os colaboradores já confirmaram a leitura.'}
          </div>
        ) : (
          <>
            <div className="divide-y divide-slate-100 border border-slate-200 rounded-xl max-h-72 overflow-y-auto">
              {paged.map((emp) => (
                <div
                  key={emp.id}
                  className="px-3.5 py-2.5 flex items-center justify-between gap-3 hover:bg-slate-50"
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <Avatar employee={emp} size="sm" />
                    <div className="min-w-0">
                      <p className="text-sm font-medium text-slate-900 truncate">{emp.name}</p>
                      <p className="text-xs text-slate-500 truncate">
                        {emp.role} · {emp.unit}
                      </p>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      onClose();
                      openEmployeeProfile(emp.id);
                    }}
                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md border border-slate-200 bg-white text-[11px] font-medium text-slate-700 hover:bg-slate-100 whitespace-nowrap shrink-0"
                  >
                    <User className="h-3 w-3" />
                    <span>Ver perfil</span>
                  </button>
                </div>
              ))}
            </div>
            <PaginationBar
              currentPage={safePage}
              totalItems={displayed.length}
              pageSize={pageSize}
              onPageChange={setPage}
              itemLabel="colaboradores"
            />
          </>
        )}
      </div>
    </Modal>
  );
};
