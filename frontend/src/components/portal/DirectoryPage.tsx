import React, { useMemo, useState } from 'react';
import { LayoutGrid, List, Mail, Phone, Search } from 'lucide-react';
import { useIntranet } from '../../context/IntranetContext';
import { Avatar } from '../shared/Avatar';
import { PaginationBar } from '../shared/PaginationBar';
import { EmptySearch } from '../shared/EmptyState';

export const DirectoryPage: React.FC = () => {
  const { employees, portalConfig, openEmployeeProfile } = useIntranet();
  const [search, setSearch] = useState('');
  const [unitFilter, setUnitFilter] = useState('Todas');
  const [deptFilter, setDeptFilter] = useState('Todos');
  const [roleFilter, setRoleFilter] = useState('Todos');
  const [viewMode, setViewMode] = useState<'cards' | 'table'>('cards');
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(12);

  const activeEmployees = useMemo(() => employees.filter((e) => e.active), [employees]);
  const roles = useMemo(
    () => Array.from(new Set(activeEmployees.map((e) => e.role))).sort(),
    [activeEmployees]
  );

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return activeEmployees.filter((e) => {
      if (
        q &&
        !e.name.toLowerCase().includes(q) &&
        !e.role.toLowerCase().includes(q) &&
        !e.email.toLowerCase().includes(q) &&
        !e.unit.toLowerCase().includes(q)
      ) {
        return false;
      }
      if (unitFilter !== 'Todas' && e.unit !== unitFilter) return false;
      if (deptFilter !== 'Todos' && e.department !== deptFilter) return false;
      if (roleFilter !== 'Todos' && e.role !== roleFilter) return false;
      return true;
    });
  }, [activeEmployees, search, unitFilter, deptFilter, roleFilter]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / pageSize));
  const safePage = Math.min(page, totalPages);
  const paged = filtered.slice((safePage - 1) * pageSize, safePage * pageSize);

  const handleModeChange = (mode: 'cards' | 'table') => {
    setViewMode(mode);
    setPageSize(mode === 'table' ? 20 : 12);
    setPage(1);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-end gap-4">
        <div className="flex items-center gap-1 p-1 bg-slate-200/70 rounded-lg self-start sm:self-auto">
          <button
            type="button"
            onClick={() => handleModeChange('cards')}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-medium transition-colors ${
              viewMode === 'cards' ? 'bg-white text-slate-950 shadow-xs' : 'text-slate-600'
            }`}
          >
            <LayoutGrid className="h-3.5 w-3.5" />
            <span>Cards</span>
          </button>
          <button
            type="button"
            onClick={() => handleModeChange('table')}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-medium transition-colors ${
              viewMode === 'table' ? 'bg-white text-slate-950 shadow-xs' : 'text-slate-600'
            }`}
          >
            <List className="h-3.5 w-3.5" />
            <span>Tabela</span>
          </button>
        </div>
      </div>

      {/* Filters */}
      <div className="bg-white border border-slate-200 rounded-xl p-4 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
        <div className="relative">
          <Search className="h-4 w-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="search"
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setPage(1);
            }}
            placeholder="Pesquisar por nome, e-mail ou loja..."
            className="w-full h-9 pl-9 pr-3 rounded-lg border border-slate-200 text-sm focus:outline-none focus:border-blue-600"
          />
        </div>
        <select
          value={unitFilter}
          onChange={(e) => {
            setUnitFilter(e.target.value);
            setPage(1);
          }}
          aria-label="Filtrar por unidade"
          className="h-9 px-3 rounded-lg border border-slate-200 text-sm text-slate-700 bg-white focus:outline-none focus:border-blue-600"
        >
          <option value="Todas">Todas as {portalConfig.units.length} unidades</option>
          {portalConfig.units.map((u) => (
            <option key={u} value={u}>
              {u}
            </option>
          ))}
        </select>
        <select
          value={deptFilter}
          onChange={(e) => {
            setDeptFilter(e.target.value);
            setPage(1);
          }}
          aria-label="Filtrar por departamento"
          className="h-9 px-3 rounded-lg border border-slate-200 text-sm text-slate-700 bg-white focus:outline-none focus:border-blue-600"
        >
          <option value="Todos">Todos os departamentos</option>
          {portalConfig.departments.map((d) => (
            <option key={d} value={d}>
              {d}
            </option>
          ))}
        </select>
        <select
          value={roleFilter}
          onChange={(e) => {
            setRoleFilter(e.target.value);
            setPage(1);
          }}
          aria-label="Filtrar por cargo"
          className="h-9 px-3 rounded-lg border border-slate-200 text-sm text-slate-700 bg-white focus:outline-none focus:border-blue-600"
        >
          <option value="Todos">Todos os cargos</option>
          {roles.map((r) => (
            <option key={r} value={r}>
              {r}
            </option>
          ))}
        </select>
      </div>

      {/* Results */}
      {filtered.length === 0 ? (
        <div className="bg-white border border-slate-200 rounded-xl">
          <EmptySearch
            query={search}
            onClear={() => {
              setSearch('');
              setUnitFilter('Todas');
              setDeptFilter('Todos');
              setRoleFilter('Todos');
              setPage(1);
            }}
          />
        </div>
      ) : viewMode === 'cards' ? (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {paged.map((emp) => (
            <button
              key={emp.id}
              type="button"
              onClick={() => openEmployeeProfile(emp.id)}
              className="bg-white border border-slate-200 rounded-xl p-5 text-left flex flex-col jrca-subtle-card"
            >
              <div className="flex items-start gap-3.5 min-w-0">
                <Avatar employee={emp} size="lg" />
                <div className="min-w-0 flex-1">
                  <p className="text-sm font-semibold text-slate-900 truncate">{emp.name}</p>
                  <p className="text-xs text-slate-600 truncate mt-0.5">{emp.role}</p>
                  <p className="text-xs text-slate-500 truncate mt-1">
                    {emp.unit} · {emp.department}
                  </p>
                </div>
              </div>
              <div className="mt-4 pt-3 border-t border-slate-100 space-y-1.5 text-xs text-slate-500">
                <div className="flex items-center gap-2 truncate">
                  <Mail className="h-3.5 w-3.5 text-blue-600/70 shrink-0" />
                  <span className="truncate">{emp.email}</span>
                </div>
                <div className="flex items-center gap-2 tabular-nums">
                  <Phone className="h-3.5 w-3.5 text-slate-400 shrink-0" />
                  <span>{emp.phone}</span>
                </div>
              </div>
            </button>
          ))}
        </div>
      ) : (
        <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50 text-xs font-medium text-slate-500">
                  <th className="py-3 px-4">Colaborador</th>
                  <th className="py-3 px-4">Cargo</th>
                  <th className="py-3 px-4">Unidade</th>
                  <th className="py-3 px-4">Departamento</th>
                  <th className="py-3 px-4">E-mail</th>
                  <th className="py-3 px-4 text-right">Telefone</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-sm">
                {paged.map((emp) => (
                  <tr
                    key={emp.id}
                    onClick={() => openEmployeeProfile(emp.id)}
                    className="hover:bg-blue-50/40 cursor-pointer transition-colors"
                  >
                    <td className="py-2.5 px-4">
                      <div className="flex items-center gap-2.5">
                        <Avatar employee={emp} size="sm" />
                        <span className="font-medium text-slate-900 whitespace-nowrap">
                          {emp.name}
                        </span>
                      </div>
                    </td>
                    <td className="py-2.5 px-4 text-slate-600 whitespace-nowrap">{emp.role}</td>
                    <td className="py-2.5 px-4 text-slate-600 whitespace-nowrap">{emp.unit}</td>
                    <td className="py-2.5 px-4 text-slate-600 whitespace-nowrap">
                      {emp.department}
                    </td>
                    <td className="py-2.5 px-4 text-slate-500 text-xs whitespace-nowrap">
                      {emp.email}
                    </td>
                    <td className="py-2.5 px-4 text-right font-mono tabular-nums text-slate-700 text-xs whitespace-nowrap">
                      {emp.phone}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      <PaginationBar
        currentPage={safePage}
        totalItems={filtered.length}
        pageSize={pageSize}
        onPageChange={setPage}
        onPageSizeChange={setPageSize}
        pageSizeOptions={viewMode === 'table' ? [15, 20, 40, 60] : [12, 24, 48]}
        itemLabel="colaboradores"
      />
    </div>
  );
};
