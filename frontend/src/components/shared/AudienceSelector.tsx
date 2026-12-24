import React, { useMemo, useState } from 'react';
import { Building2, Globe, Search, User, Users, X } from 'lucide-react';
import { AudienceSegmentation, Employee } from '../../types/intranet';

interface AudienceSelectorProps {
  value: AudienceSegmentation;
  onChange: (next: AudienceSegmentation) => void;
  units: string[];
  departments: string[];
  employees: Employee[];
  compact?: boolean;
}

export const AudienceSelector: React.FC<AudienceSelectorProps> = ({
  value,
  onChange,
  units,
  departments,
  employees,
  compact = false,
}) => {
  const [empSearch, setEmpSearch] = useState('');
  const [unitSearch, setUnitSearch] = useState('');

  const employeeIds = value.employeeIds || [];

  const filteredEmployees = useMemo(() => {
    const q = empSearch.trim().toLowerCase();
    const list = employees.filter((e) => e.active);
    if (!q) return list.slice(0, 8);
    return list
      .filter(
        (e) =>
          e.name.toLowerCase().includes(q) ||
          e.email.toLowerCase().includes(q) ||
          e.unit.toLowerCase().includes(q) ||
          e.department.toLowerCase().includes(q)
      )
      .slice(0, 12);
  }, [empSearch, employees]);

  const filteredUnits = useMemo(() => {
    const q = unitSearch.trim().toLowerCase();
    if (!q) return units;
    return units.filter((u) => u.toLowerCase().includes(q));
  }, [unitSearch, units]);

  const toggleItem = (field: 'units' | 'departments' | 'shifts' | 'employeeIds', item: string) => {
    const current = field === 'employeeIds' ? employeeIds : value[field];
    const next = current.includes(item)
      ? current.filter((x) => x !== item)
      : [...current, item];
    onChange({ ...value, scope: 'custom', [field]: next });
  };

  const selectedEmployees = employeeIds
    .map((id) => employees.find((e) => e.id === id))
    .filter(Boolean) as Employee[];

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="text-xs font-semibold text-slate-900">
          Destinatários / Público-alvo
        </span>
        <div className="inline-flex items-center gap-1 bg-slate-100 p-0.5 rounded-lg">
          <button
            type="button"
            onClick={() =>
              onChange({
                scope: 'all',
                units: [],
                departments: [],
                roles: [],
                shifts: [],
                employeeIds: [],
              })
            }
            className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-[11px] font-medium transition-colors ${
              value.scope === 'all'
                ? 'bg-white text-slate-950 shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <Globe className="h-3 w-3" />
            <span>Toda a empresa</span>
          </button>
          <button
            type="button"
            onClick={() => onChange({ ...value, scope: 'custom' })}
            className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-[11px] font-medium transition-colors ${
              value.scope === 'custom'
                ? 'bg-white text-slate-950 shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <Users className="h-3 w-3" />
            <span>Segmentado / Individual</span>
          </button>
        </div>
      </div>

      {value.scope === 'custom' && (
        <div className={`space-y-4 bg-slate-50 border border-slate-200 rounded-xl ${compact ? 'p-3' : 'p-4'} text-xs`}>
          {/* Specific Employee(s) — e.g., individual contracts */}
          <div className="space-y-2">
            <div className="flex items-center gap-1.5 font-semibold text-slate-800">
              <User className="h-3.5 w-3.5 text-red-600" />
              <span>Colaborador(es) específico(s) (ex.: contrato individual)</span>
            </div>

            {selectedEmployees.length > 0 && (
              <div className="flex flex-wrap gap-1.5">
                {selectedEmployees.map((emp) => (
                  <span
                    key={emp.id}
                    className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-blue-700 text-white text-[11px] font-medium"
                  >
                    <span>{emp.name}</span>
                    <button
                      type="button"
                      onClick={() => toggleItem('employeeIds', emp.id)}
                      aria-label={`Remover ${emp.name}`}
                      className="hover:text-red-200"
                    >
                      <X className="h-3 w-3" />
                    </button>
                  </span>
                ))}
              </div>
            )}

            <div className="relative">
              <Search className="h-3.5 w-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="search"
                value={empSearch}
                onChange={(e) => setEmpSearch(e.target.value)}
                placeholder="Buscar entre os 600 colaboradores por nome, e-mail ou loja..."
                className="w-full h-8 pl-8 pr-3 rounded-lg border border-slate-300 bg-white text-xs focus:outline-none focus:border-blue-600"
              />
            </div>

            <div className="max-h-36 overflow-y-auto bg-white border border-slate-200 rounded-lg divide-y divide-slate-100">
              {filteredEmployees.map((emp) => {
                const selected = employeeIds.includes(emp.id);
                return (
                  <button
                    key={emp.id}
                    type="button"
                    onClick={() => toggleItem('employeeIds', emp.id)}
                    className={`w-full px-3 py-1.5 flex items-center justify-between gap-2 text-left text-[11px] transition-colors ${
                      selected ? 'bg-blue-50 text-blue-900 font-semibold' : 'hover:bg-slate-50 text-slate-700'
                    }`}
                  >
                    <span className="truncate">
                      {emp.name}{' '}
                      <span className="font-normal text-slate-500">
                        · {emp.role} · {emp.unit.split(' — ')[0]}
                      </span>
                    </span>
                    <span className="shrink-0 font-semibold">
                      {selected ? 'Selecionado' : '+ Adicionar'}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Units / Stores */}
          <div className="space-y-2 pt-3 border-t border-slate-200">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-1.5 font-semibold text-slate-800">
                <Building2 className="h-3.5 w-3.5 text-blue-700" />
                <span>Lojas / Unidades ({value.units.length} selecionada(s))</span>
              </div>
              <input
                type="search"
                value={unitSearch}
                onChange={(e) => setUnitSearch(e.target.value)}
                placeholder="Filtrar loja..."
                className="h-7 px-2.5 rounded-md border border-slate-200 bg-white text-[11px] focus:outline-none focus:border-blue-600"
              />
            </div>
            <div className="flex flex-wrap gap-1.5 max-h-36 overflow-y-auto p-0.5">
              {filteredUnits.map((u) => {
                const active = value.units.includes(u);
                return (
                  <button
                    key={u}
                    type="button"
                    onClick={() => toggleItem('units', u)}
                    className={`px-2.5 py-1 rounded-md border text-[11px] font-medium transition-colors ${
                      active
                        ? 'bg-slate-950 text-white border-slate-950'
                        : 'bg-white text-slate-600 border-slate-200 hover:border-slate-400'
                    }`}
                  >
                    {u}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Departments */}
          <div className="space-y-2 pt-3 border-t border-slate-200">
            <p className="font-semibold text-slate-800">
              Setores / Departamentos ({value.departments.length})
            </p>
            <div className="flex flex-wrap gap-1.5">
              {departments.map((d) => {
                const active = value.departments.includes(d);
                return (
                  <button
                    key={d}
                    type="button"
                    onClick={() => toggleItem('departments', d)}
                    className={`px-2.5 py-1 rounded-md border text-[11px] font-medium transition-colors ${
                      active
                        ? 'bg-blue-700 text-white border-blue-700'
                        : 'bg-white text-slate-600 border-slate-200 hover:border-slate-400'
                    }`}
                  >
                    {d}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Shifts */}
          <div className="space-y-2 pt-3 border-t border-slate-200">
            <p className="font-semibold text-slate-800">Turnos</p>
            <div className="flex flex-wrap gap-1.5">
              {['Comercial', 'Manhã', 'Tarde', 'Noite'].map((s) => {
                const active = value.shifts.includes(s);
                return (
                  <button
                    key={s}
                    type="button"
                    onClick={() => toggleItem('shifts', s)}
                    className={`px-2.5 py-1 rounded-md border text-[11px] font-medium transition-colors ${
                      active
                        ? 'bg-slate-950 text-white border-slate-950'
                        : 'bg-white text-slate-600 border-slate-200 hover:border-slate-400'
                    }`}
                  >
                    {s}
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
