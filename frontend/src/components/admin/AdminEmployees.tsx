import React, { useMemo, useState } from 'react';
import { Check, Copy, Edit3, ExternalLink, Link2, Palmtree, Plus, RefreshCw, Search, UserMinus } from 'lucide-react';
import { useIntranet } from '../../context/IntranetContext';
import { Employee, UserRole } from '../../types/intranet';
import { Avatar } from '../shared/Avatar';
import { Modal } from '../shared/Modal';
import { PaginationBar } from '../shared/PaginationBar';
import { formatVacationShort, hasVacation, parseVacation } from '../../utils/vacation';

const MONTHS_PT = ['jan', 'fev', 'mar', 'abr', 'mai', 'jun', 'jul', 'ago', 'set', 'out', 'nov', 'dez'];

function formatBirthdayFromMmDd(mmdd: string): string {
  const [mm, dd] = mmdd.split('-');
  const mIdx = Number(mm) - 1;
  if (!dd || mIdx < 0 || mIdx > 11) return '—';
  return `${Number(dd)} de ${MONTHS_PT[mIdx]}`;
}

function computeTenureLabel(hireDate: string): string {
  if (!hireDate) return 'Recém-chegado';
  const hireYear = Number(hireDate.slice(0, 4));
  const years = 2026 - hireYear;
  if (Number.isNaN(years) || years <= 0) return 'Recém-chegado';
  return years === 1 ? '1 ano' : `${years} anos`;
}

export const AdminEmployees: React.FC = () => {
  const {
    employees,
    portalConfig,
    addEmployee,
    updateEmployee,
    toggleEmployeeActive,
    offboardEmployee,
    openEmployeeProfile,
    getActivationLink,
    regenerateActivationToken,
    openActivationPreview,
    saveEmployeeVacation,
    pushToast,
  } = useIntranet();

  const [search, setSearch] = useState('');
  const [unitFilter, setUnitFilter] = useState('Todas');
  const [deptFilter, setDeptFilter] = useState('Todos');
  const [statusFilter, setStatusFilter] = useState<'todos' | 'ativos' | 'pendentes' | 'inativos'>('todos');
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(15);
  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [activationModalEmp, setActivationModalEmp] = useState<Employee | null>(null);
  const [copiedLink, setCopiedLink] = useState(false);
  const [offboardTarget, setOffboardTarget] = useState<Employee | null>(null);
  const [vacationTarget, setVacationTarget] = useState<Employee | null>(null);
  const [vacationForm, setVacationForm] = useState({ start: '', end: '' });
  const [offboardForm, setOffboardForm] = useState({
    reason: 'Pedido de demissão',
    date: '2026-12-22',
    note: '',
  });

  const upcomingVacations = useMemo(() => {
    return employees
      .filter((e) => e.active && hasVacation(e))
      .sort((a, b) => {
        const sa = parseVacation(a).start || '9999-99-99';
        const sb = parseVacation(b).start || '9999-99-99';
        return sa.localeCompare(sb);
      });
  }, [employees]);

  const openVacationModal = (emp: Employee) => {
    const v = parseVacation(emp);
    setVacationTarget(emp);
    setVacationForm({ start: v.start || '', end: v.end || '' });
  };

  const [form, setForm] = useState({
    name: '',
    role: '',
    accessRole: 'colaborador' as UserRole,
    unit: portalConfig.units[0],
    department: portalConfig.departments[0],
    sector: '',
    shift: 'Comercial' as Employee['shift'],
    email: '',
    username: '',
    extension: '4000',
    phone: '(82) 99000-0000',
    managerId: 'emp-2' as string | null,
    hireDate: '2026-12-22',
    tenureLabel: 'Recém-chegado',
    birthday: '01-10',
    birthdayLabel: '10 de jan',
    bio: 'Novo integrante do Grupo JRCA.',
    active: true,
  });

  const activeCount = useMemo(() => employees.filter((e) => e.active).length, [employees]);
  const inactiveCount = employees.length - activeCount;

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return employees.filter((e) => {
      if (unitFilter !== 'Todas' && e.unit !== unitFilter) return false;
      if (deptFilter !== 'Todos' && e.department !== deptFilter) return false;
      if (statusFilter === 'ativos' && !e.active) return false;
      if (statusFilter === 'pendentes' && e.accountStatus !== 'pendente') return false;
      if (statusFilter === 'inativos' && e.active) return false;
      return (
        !q ||
        e.name.toLowerCase().includes(q) ||
        e.email.toLowerCase().includes(q) ||
        e.role.toLowerCase().includes(q) ||
        e.unit.toLowerCase().includes(q)
      );
    });
  }, [employees, search, unitFilter, deptFilter, statusFilter]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / pageSize));
  const safePage = Math.min(page, totalPages);
  const paged = filtered.slice((safePage - 1) * pageSize, safePage * pageSize);

  const openNew = () => {
    setEditingId(null);
    setForm({
      name: '',
      role: '',
      accessRole: 'colaborador',
      unit: portalConfig.units[0],
      department: portalConfig.departments[0],
      sector: 'Geral',
      shift: 'Comercial',
      email: '',
      username: '',
      extension: '4500',
      phone: '(82) 99123-4567',
      managerId: 'emp-2',
      hireDate: '2026-12-22',
      tenureLabel: 'Recém-chegado',
      birthday: '05-20',
      birthdayLabel: '20 de mai',
      bio: 'Novo integrante do Grupo JRCA.',
      active: true,
    });
    setModalOpen(true);
  };

  const openEdit = (emp: Employee) => {
    setEditingId(emp.id);
    setForm({
      name: emp.name,
      role: emp.role,
      accessRole: emp.accessRole,
      unit: emp.unit,
      department: emp.department,
      sector: emp.sector,
      shift: emp.shift,
      email: emp.email,
      username: emp.username || emp.email.split('@')[0] || '',
      extension: emp.extension,
      phone: emp.phone,
      managerId: emp.managerId,
      hireDate: emp.hireDate,
      tenureLabel: emp.tenureLabel,
      birthday: emp.birthday,
      birthdayLabel: emp.birthdayLabel,
      bio: emp.bio,
      active: emp.active,
    });
    setModalOpen(true);
  };

  const handleSave = () => {
    if (!form.name.trim() || !form.email.trim() || !form.username.trim()) {
      pushToast(
        'Campos obrigatórios',
        'Preencha nome completo, e-mail corporativo e usuário de acesso.',
        'warning'
      );
      return;
    }
    const payload = {
      ...form,
      username: form.username.trim().toLowerCase(),
      birthdayLabel: formatBirthdayFromMmDd(form.birthday),
      tenureLabel: computeTenureLabel(form.hireDate),
    };
    if (editingId) {
      updateEmployee(editingId, payload);
      setModalOpen(false);
    } else {
      const created = addEmployee(payload);
      setModalOpen(false);
      setCopiedLink(false);
      setActivationModalEmp(created);
    }
  };

  const handleCopyLink = (link: string) => {
    if (navigator.clipboard?.writeText) {
      navigator.clipboard.writeText(link).catch(() => {});
    }
    setCopiedLink(true);
    pushToast('Link copiado', 'Envie este link para o colaborador ativar a conta.');
    window.setTimeout(() => setCopiedLink(false), 2400);
  };

  const accessLabels: Record<UserRole, string> = {
    colaborador: 'Colaborador',
    gestor: 'Gestor de setor',
    analista_dp: 'Analista DP (Operacional)',
    administrador: 'Gestor DP (Admin geral)',
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-bold text-slate-900 tracking-tight">
            Gerenciamento de colaboradores
          </h1>
          <p className="text-sm text-slate-600 mt-1 tabular-nums">
            {employees.length.toLocaleString('pt-BR')} cadastrados ·{' '}
            <span className="font-semibold text-emerald-700">
              {activeCount.toLocaleString('pt-BR')} ativos
            </span>{' '}
            ·{' '}
            <span className="text-slate-500">
              {inactiveCount.toLocaleString('pt-BR')} inativos
            </span>{' '}
            em {portalConfig.units.length} unidades.
          </p>
        </div>
        <button
          type="button"
          onClick={openNew}
          className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg text-xs font-semibold text-white whitespace-nowrap shrink-0 hover:opacity-90 transition-opacity"
          style={{ backgroundColor: portalConfig.accentColor }}
        >
          <Plus className="h-3.5 w-3.5" />
          <span>Cadastrar colaborador</span>
        </button>
      </div>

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
            placeholder="Buscar por nome, cargo, e-mail..."
            className="w-full h-9 pl-9 pr-3 rounded-lg bg-white border border-slate-200 text-sm focus:outline-none focus:border-blue-600"
          />
        </div>
        <select
          value={unitFilter}
          onChange={(e) => {
            setUnitFilter(e.target.value);
            setPage(1);
          }}
          className="h-9 px-3 rounded-lg bg-white border border-slate-200 text-sm text-slate-700 focus:outline-none focus:border-blue-600"
        >
          <option value="Todas">Todas as {portalConfig.units.length} lojas</option>
          {portalConfig.units.map((u) => (
            <option key={u}>{u}</option>
          ))}
        </select>
        <select
          value={deptFilter}
          onChange={(e) => {
            setDeptFilter(e.target.value);
            setPage(1);
          }}
          className="h-9 px-3 rounded-lg bg-white border border-slate-200 text-sm text-slate-700 focus:outline-none focus:border-blue-600"
        >
          <option value="Todos">Todos os departamentos</option>
          {portalConfig.departments.map((d) => (
            <option key={d}>{d}</option>
          ))}
        </select>
        <select
          value={statusFilter}
          onChange={(e) => {
            setStatusFilter(e.target.value as 'todos' | 'ativos' | 'pendentes' | 'inativos');
            setPage(1);
          }}
          className="h-9 px-3 rounded-lg bg-white border border-slate-200 text-sm text-slate-700 focus:outline-none focus:border-blue-600"
        >
          <option value="todos">Todos os status</option>
          <option value="ativos">Apenas ativos</option>
          <option value="pendentes">Pendentes de ativação</option>
          <option value="inativos">Apenas inativos</option>
        </select>
      </div>

      {upcomingVacations.length > 0 && (
        <section className="bg-white border border-slate-200 rounded-xl overflow-hidden">
          <div className="px-5 py-3.5 border-b border-slate-200 bg-slate-50 flex items-center justify-between gap-3">
            <h2 className="text-xs font-semibold text-slate-800 inline-flex items-center gap-1.5">
              <Palmtree className="h-3.5 w-3.5 text-emerald-600" />
              Férias programadas ({upcomingVacations.length})
            </h2>
            <span className="text-[11px] text-slate-500">Ordenado pela data de início</span>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <tbody className="divide-y divide-slate-100 text-sm">
                {upcomingVacations.slice(0, 8).map((emp) => (
                  <tr key={emp.id} className="hover:bg-slate-50">
                    <td className="py-2.5 px-4 w-10">
                      <Avatar employee={emp} size="xs" />
                    </td>
                    <td className="py-2.5 px-2 font-medium text-slate-900">{emp.name}</td>
                    <td className="py-2.5 px-4 text-xs text-slate-600">{emp.unit}</td>
                    <td className="py-2.5 px-4 text-xs text-slate-600">{emp.role}</td>
                    <td className="py-2.5 px-4 text-xs font-semibold text-emerald-700 whitespace-nowrap">
                      {formatVacationShort(emp)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
            {upcomingVacations.length > 8 && (
              <p className="px-5 py-2.5 text-[11px] text-slate-400 border-t border-slate-100">
                +{upcomingVacations.length - 8} colaboradores com férias programadas
              </p>
            )}
          </div>
        </section>
      )}

      <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50 text-xs font-medium text-slate-500">
                <th className="py-3 px-4">Colaborador</th>
                <th className="py-3 px-4">Unidade</th>
                <th className="py-3 px-4">Departamento</th>
                <th className="py-3 px-4">Férias</th>
                <th className="py-3 px-4">Permissão</th>
                <th className="py-3 px-4">Status</th>
                <th className="py-3 px-4 text-right">Ações</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-sm">
              {paged.map((emp) => (
                <tr key={emp.id} className="hover:bg-blue-50/40 transition-colors">
                  <td className="py-2.5 px-4">
                    <button
                      type="button"
                      onClick={() => openEmployeeProfile(emp.id)}
                      className="flex items-center gap-2.5 text-left"
                    >
                      <Avatar employee={emp} size="sm" />
                      <div>
                        <div className="flex items-center gap-1.5">
                          <p className="font-medium text-slate-900 whitespace-nowrap">{emp.name}</p>
                          {emp.isInstitutional && (
                            <span className="px-1.5 py-0.5 rounded bg-slate-900 text-white text-[9px] font-semibold shrink-0">
                              Institucional
                            </span>
                          )}
                        </div>
                        <p className="text-[11px] text-slate-500 whitespace-nowrap">{emp.role}</p>
                      </div>
                    </button>
                  </td>
                  <td className="py-2.5 px-4 text-xs text-slate-600 whitespace-nowrap">{emp.unit}</td>
                  <td className="py-2.5 px-4 text-xs text-slate-600 whitespace-nowrap">{emp.department}</td>
                  <td className="py-2.5 px-4 text-xs whitespace-nowrap">
                    {hasVacation(emp) ? (
                      <button
                        type="button"
                        onClick={() => openVacationModal(emp)}
                        className="font-semibold text-emerald-700 hover:underline"
                        title="Clique para editar as férias"
                      >
                        {formatVacationShort(emp)}
                      </button>
                    ) : (
                      <button
                        type="button"
                        onClick={() => openVacationModal(emp)}
                        className="text-slate-400 hover:text-emerald-700"
                        title="Programar férias"
                      >
                        —
                      </button>
                    )}
                  </td>
                  <td className="py-2.5 px-4 text-xs font-medium text-slate-800 whitespace-nowrap">
                    {accessLabels[emp.accessRole]}
                  </td>
                  <td className="py-2.5 px-4 text-xs whitespace-nowrap">
                    {emp.accountStatus === 'pendente' ? (
                      <button
                        type="button"
                        onClick={() => {
                          setCopiedLink(false);
                          setActivationModalEmp(emp);
                        }}
                        className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-amber-50 border border-amber-200 text-amber-800 font-semibold hover:bg-amber-100"
                      >
                        <Link2 className="h-3 w-3" />
                        <span>Pendente ativação</span>
                      </button>
                    ) : (
                      <button
                        type="button"
                        onClick={() => {
                          if (emp.active && !emp.isInstitutional) {
                            setOffboardForm({
                              reason: 'Pedido de demissão',
                              date: '2026-12-22',
                              note: '',
                            });
                            setOffboardTarget(emp);
                          } else {
                            toggleEmployeeActive(emp.id);
                          }
                        }}
                        title={
                          !emp.active && emp.offboardingDate
                            ? `Desligado em ${emp.offboardingDate.split('-').reverse().join('/')} (${emp.offboardingReason || 'Motivo não informado'})`
                            : undefined
                        }
                        className={`font-semibold hover:underline ${
                          emp.active ? 'text-emerald-700' : 'text-slate-400'
                        }`}
                      >
                        {emp.active ? 'Ativo' : emp.offboardingDate ? 'Desligado' : 'Inativo'}
                      </button>
                    )}
                    {!emp.active && emp.offboardingDate && (
                      <p className="text-[10px] text-slate-400 mt-0.5 tabular-nums">
                        {emp.offboardingDate.split('-').reverse().join('/')} · {emp.offboardingReason || 'Offboarding'}
                      </p>
                    )}
                  </td>
                  <td className="py-2.5 px-4 text-right whitespace-nowrap">
                    <div className="inline-flex items-center gap-1">
                      <button
                        type="button"
                        onClick={() => {
                          setCopiedLink(false);
                          setActivationModalEmp(emp);
                        }}
                        title="Link de ativação / redefinição"
                        aria-label="Link de ativação"
                        className="p-1.5 rounded text-slate-500 hover:text-slate-900 hover:bg-slate-100"
                      >
                        <Link2 className="h-4 w-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => openVacationModal(emp)}
                        title="Programar férias"
                        aria-label="Programar férias"
                        className="p-1.5 rounded text-slate-500 hover:text-emerald-700 hover:bg-emerald-50"
                      >
                        <Palmtree className="h-4 w-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => openEdit(emp)}
                        title="Editar colaborador"
                        aria-label="Editar colaborador"
                        className="p-1.5 rounded text-slate-500 hover:text-slate-900 hover:bg-slate-100"
                      >
                        <Edit3 className="h-4 w-4" />
                      </button>
                      {emp.active && !emp.isInstitutional && (
                        <button
                          type="button"
                          onClick={() => {
                            setOffboardForm({
                              reason: 'Pedido de demissão',
                              date: '2026-12-22',
                              note: '',
                            });
                            setOffboardTarget(emp);
                          }}
                          title="Registrar desligamento (offboarding)"
                          aria-label="Desligar colaborador"
                          className="p-1.5 rounded text-slate-500 hover:text-red-700 hover:bg-red-50"
                        >
                          <UserMinus className="h-4 w-4" />
                        </button>
                      )}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      <PaginationBar
        currentPage={safePage}
        totalItems={filtered.length}
        pageSize={pageSize}
        onPageChange={setPage}
        onPageSizeChange={setPageSize}
        pageSizeOptions={[15, 25, 50, 100]}
        itemLabel="colaboradores"
      />

      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editingId ? 'Editar colaborador' : 'Cadastrar colaborador'}
        footer={
          <>
            <button
              type="button"
              onClick={() => setModalOpen(false)}
              className="px-4 py-2 rounded-lg border border-slate-200 text-xs font-medium text-slate-700"
            >
              Cancelar
            </button>
            <button
              type="button"
              onClick={handleSave}
              className="px-4 py-2 rounded-lg text-xs font-semibold text-white"
              style={{ backgroundColor: portalConfig.accentColor }}
            >
              Salvar
            </button>
          </>
        }
      >
        <div className="space-y-3.5">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Nome completo</label>
              <input
                type="text"
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
                className="w-full h-9 px-3 rounded-lg border border-slate-300 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">E-mail corporativo *</label>
              <input
                type="email"
                required
                value={form.email}
                onChange={(e) => {
                  const nextEmail = e.target.value;
                  setForm((prev) => ({
                    ...prev,
                    email: nextEmail,
                    username:
                      !editingId && (!prev.username || prev.username === prev.email.split('@')[0])
                        ? nextEmail.split('@')[0].toLowerCase()
                        : prev.username,
                  }));
                }}
                placeholder="nome@grupojrca.com.br"
                className="w-full h-9 px-3 rounded-lg border border-slate-300 text-sm"
              />
            </div>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Usuário de acesso (login) *</label>
              <input
                type="text"
                required
                value={form.username}
                onChange={(e) => setForm({ ...form, username: e.target.value })}
                placeholder="ex.: joao.silva"
                className="w-full h-9 px-3 rounded-lg border border-slate-300 text-sm font-mono"
              />
              {!editingId && (
                <p className="text-[11px] text-slate-500 mt-1">
                  No link de ativação, o colaborador apenas definirá a senha de acesso.
                </p>
              )}
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Telefone</label>
              <input
                type="text"
                value={form.phone}
                onChange={(e) => setForm({ ...form, phone: e.target.value })}
                placeholder="(82) 99000-0000"
                className="w-full h-9 px-3 rounded-lg border border-slate-300 text-sm"
              />
            </div>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Cargo</label>
              <input
                type="text"
                value={form.role}
                onChange={(e) => setForm({ ...form, role: e.target.value })}
                className="w-full h-9 px-3 rounded-lg border border-slate-300 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Perfil de permissão</label>
              <select
                value={form.accessRole}
                onChange={(e) => setForm({ ...form, accessRole: e.target.value as UserRole })}
                className="w-full h-9 px-2.5 rounded-lg border border-slate-300 text-sm bg-white"
              >
                <option value="colaborador">Colaborador (Portal)</option>
                <option value="gestor">Gestor de setor (Portal + Área do Gestor)</option>
                <option value="analista_dp">Analista DP (Admin operacional)</option>
                <option value="administrador">Gestor DP (Admin geral)</option>
              </select>
              <p className="text-[11px] text-slate-500 mt-1">
                Apenas integrantes do DP acessam o Painel Administrativo.
              </p>
            </div>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Unidade</label>
              <select
                value={form.unit}
                onChange={(e) => setForm({ ...form, unit: e.target.value })}
                className="w-full h-9 px-2.5 rounded-lg border border-slate-300 text-sm bg-white"
              >
                {portalConfig.units.map((u) => <option key={u}>{u}</option>)}
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Departamento</label>
              <select
                value={form.department}
                onChange={(e) => setForm({ ...form, department: e.target.value })}
                className="w-full h-9 px-2.5 rounded-lg border border-slate-300 text-sm bg-white"
              >
                {portalConfig.departments.map((d) => <option key={d}>{d}</option>)}
              </select>
            </div>
          </div>

          <div className="pt-2 border-t border-slate-100 space-y-3">
            <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">
              Datas para celebrações automáticas (Gente e Gestão)
            </p>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Data de nascimento (dia e mês)
                </label>
                <input
                  type="date"
                  value={form.birthday ? `2000-${form.birthday}` : ''}
                  onChange={(e) => {
                    const mmdd = e.target.value ? e.target.value.slice(5, 10) : '';
                    setForm({
                      ...form,
                      birthday: mmdd,
                      birthdayLabel: formatBirthdayFromMmDd(mmdd),
                    });
                  }}
                  className="w-full h-9 px-3 rounded-lg border border-slate-300 text-sm"
                />
                <p className="text-[11px] text-slate-500 mt-1">
                  Postagem automática de parabéns em {formatBirthdayFromMmDd(form.birthday)}.
                </p>
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Data de admissão (tempo de casa)
                </label>
                <input
                  type="date"
                  value={form.hireDate}
                  onChange={(e) =>
                    setForm({
                      ...form,
                      hireDate: e.target.value,
                      tenureLabel: computeTenureLabel(e.target.value),
                    })
                  }
                  className="w-full h-9 px-3 rounded-lg border border-slate-300 text-sm"
                />
                <p className="text-[11px] text-slate-500 mt-1">
                  Tempo de casa atual: <strong>{computeTenureLabel(form.hireDate)}</strong>
                </p>
              </div>
            </div>
          </div>

          <div className="pt-2 border-t border-slate-100 space-y-3">
            <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">
              Lotação interna
            </p>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">Setor / equipe</label>
                <input
                  type="text"
                  value={form.sector}
                  onChange={(e) => setForm({ ...form, sector: e.target.value })}
                  placeholder="Ex.: Recepção, Oficina, Vendas"
                  className="w-full h-9 px-3 rounded-lg border border-slate-300 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">Gestor direto</label>
                <select
                  value={form.managerId || ''}
                  onChange={(e) => setForm({ ...form, managerId: e.target.value || null })}
                  className="w-full h-9 px-2.5 rounded-lg border border-slate-300 text-sm bg-white"
                >
                  <option value="">Sem gestor atribuído</option>
                  {employees
                    .filter((e) => !e.isInstitutional && (e.accessRole === 'gestor' || e.accessRole === 'administrador' || e.accessRole === 'analista_dp'))
                    .slice(0, 30)
                    .map((m) => (
                      <option key={m.id} value={m.id}>{m.name} ({m.role})</option>
                    ))}
                </select>
              </div>
            </div>
            <p className="text-[11px] text-slate-500 leading-relaxed">
              Campos opcionais como interesses/hobbies, competências e contato de emergência são preenchidos diretamente pelo próprio colaborador na tela de perfil.
            </p>
          </div>
        </div>
      </Modal>

      {/* Account Activation Link Modal */}
      <Modal
        open={Boolean(activationModalEmp)}
        onClose={() => setActivationModalEmp(null)}
        title="Link de ativação de conta"
        subtitle={
          activationModalEmp
            ? `Envie este link para ${activationModalEmp.name} definir a senha de acesso.`
            : undefined
        }
        footer={
          <>
            <button
              type="button"
              onClick={() => setActivationModalEmp(null)}
              className="px-4 py-2 rounded-lg border border-slate-200 text-xs font-medium text-slate-700"
            >
              Fechar
            </button>
            {activationModalEmp?.activationToken && (
              <button
                type="button"
                onClick={() => {
                  const tok = activationModalEmp.activationToken!;
                  setActivationModalEmp(null);
                  openActivationPreview(tok);
                }}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg text-xs font-semibold text-white bg-slate-900 hover:bg-slate-800"
              >
                <ExternalLink className="h-3.5 w-3.5" />
                <span>Testar ativação agora</span>
              </button>
            )}
          </>
        }
      >
        {activationModalEmp && (() => {
          const liveEmp =
            employees.find((e) => e.id === activationModalEmp.id) || activationModalEmp;
          const token = liveEmp.activationToken;
          const link = token ? getActivationLink(token) : '';
          const userLabel = liveEmp.username || liveEmp.email.split('@')[0];

          return (
            <div className="space-y-4">
              <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 text-xs space-y-1.5">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-slate-500">Usuário</span>
                  <span className="font-mono font-semibold text-slate-900">{userLabel}</span>
                </div>
                <div className="flex items-center justify-between gap-2">
                  <span className="text-slate-500">Status da conta</span>
                  <span
                    className={`font-semibold ${
                      liveEmp.accountStatus === 'pendente' ? 'text-amber-700' : 'text-emerald-700'
                    }`}
                  >
                    {liveEmp.accountStatus === 'pendente' ? 'Pendente de ativação' : 'Ativada'}
                  </span>
                </div>
              </div>

              {token ? (
                <div className="space-y-2">
                  <label className="block text-xs font-medium text-slate-700">
                    Link exclusivo de ativação
                  </label>
                  <div className="flex items-center gap-2">
                    <input
                      type="text"
                      readOnly
                      value={link}
                      className="flex-1 h-9 px-3 rounded-lg border border-slate-300 bg-slate-50 text-xs font-mono text-slate-700"
                    />
                    <button
                      type="button"
                      onClick={() => handleCopyLink(link)}
                      className="inline-flex items-center gap-1.5 h-9 px-3 rounded-lg border border-slate-300 bg-white hover:bg-slate-50 text-xs font-semibold text-slate-800 whitespace-nowrap"
                    >
                      {copiedLink ? <Check className="h-3.5 w-3.5 text-emerald-600" /> : <Copy className="h-3.5 w-3.5" />}
                      <span>{copiedLink ? 'Copiado' : 'Copiar'}</span>
                    </button>
                  </div>
                  <p className="text-[11px] text-slate-500 leading-relaxed">
                    Ao abrir este link, o colaborador visualiza seu e-mail e usuário cadastrados pelo DP, define apenas a senha pessoal e entra automaticamente. Nos próximos acessos, ele usa o login normalmente.
                  </p>
                </div>
              ) : (
                <div className="space-y-3">
                  <p className="text-xs text-slate-600 leading-relaxed">
                    Esta conta já está ativada. Caso o colaborador precise redefinir o acesso, gere um novo link de ativação abaixo.
                  </p>
                  <button
                    type="button"
                    onClick={() => {
                      const newTok = regenerateActivationToken(liveEmp.id);
                      if (newTok) {
                        setActivationModalEmp({
                          ...liveEmp,
                          accountStatus: 'pendente',
                          activationToken: newTok,
                        });
                      }
                    }}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-slate-300 bg-white hover:bg-slate-50 text-xs font-semibold text-slate-800"
                  >
                    <RefreshCw className="h-3.5 w-3.5" />
                    <span>Gerar novo link de ativação</span>
                  </button>
                </div>
              )}
            </div>
          );
        })()}
      </Modal>

      {/* Offboarding / Central de Desligamento Modal */}
      <Modal
        open={Boolean(offboardTarget)}
        onClose={() => setOffboardTarget(null)}
        title="Central de desligamento (Offboarding)"
        subtitle={
          offboardTarget
            ? `Encerrar acesso de ${offboardTarget.name} (${offboardTarget.unit}).`
            : undefined
        }
        maxWidthClass="max-w-md"
        footer={
          offboardTarget && (
            <>
              <button
                type="button"
                onClick={() => setOffboardTarget(null)}
                className="px-4 py-2 rounded-lg border border-slate-200 text-xs font-medium text-slate-700"
              >
                Cancelar
              </button>
              <button
                type="button"
                onClick={() => {
                  offboardEmployee(offboardTarget.id, {
                    reason: offboardForm.reason,
                    date: offboardForm.date,
                    note: offboardForm.note.trim() || undefined,
                  });
                  setOffboardTarget(null);
                }}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg text-xs font-semibold text-white bg-red-600 hover:bg-red-700"
              >
                <UserMinus className="h-3.5 w-3.5" />
                <span>Confirmar desligamento</span>
              </button>
            </>
          )
        }
      >
        {offboardTarget && (
          <div className="space-y-4">
            <div className="p-3 rounded-lg bg-amber-50 border border-amber-200 text-[11px] text-amber-900 leading-relaxed">
              O acesso ao portal será encerrado imediatamente, qualquer link de ativação pendente será invalidado e o registro ficará salvo na Auditoria.
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Motivo do desligamento
              </label>
              <select
                value={offboardForm.reason}
                onChange={(e) => setOffboardForm((p) => ({ ...p, reason: e.target.value }))}
                className="w-full h-9 px-2.5 rounded-lg border border-slate-300 bg-white text-sm"
              >
                <option value="Pedido de demissão">Pedido de demissão</option>
                <option value="Sem justa causa">Sem justa causa</option>
                <option value="Com justa causa">Com justa causa</option>
                <option value="Término de contrato">Término de contrato</option>
                <option value="Aposentadoria">Aposentadoria</option>
                <option value="Outro">Outro</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Data efetiva
              </label>
              <input
                type="date"
                value={offboardForm.date}
                onChange={(e) => setOffboardForm((p) => ({ ...p, date: e.target.value }))}
                className="w-full h-9 px-3 rounded-lg border border-slate-300 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Observações / transferência de pendências (opcional)
              </label>
              <textarea
                rows={3}
                value={offboardForm.note}
                onChange={(e) => setOffboardForm((p) => ({ ...p, note: e.target.value }))}
                placeholder="Ex.: Equipamentos devolvidos ao TI; carteira assumida pelo gestor da unidade."
                className="w-full p-2.5 rounded-lg border border-slate-300 text-xs focus:outline-none focus:border-blue-600"
              />
            </div>
          </div>
        )}
      </Modal>

      {/* Férias Modal */}
      <Modal
        open={Boolean(vacationTarget)}
        onClose={() => setVacationTarget(null)}
        title="Programar férias"
        subtitle={
          vacationTarget
            ? `${vacationTarget.name} · ${vacationTarget.unit} · ${vacationTarget.role}`
            : undefined
        }
        maxWidthClass="max-w-md"
        footer={
          vacationTarget && (
            <>
              <button
                type="button"
                onClick={() => setVacationTarget(null)}
                className="px-4 py-2 rounded-lg border border-slate-200 text-xs font-medium text-slate-700"
              >
                Cancelar
              </button>
              <button
                type="button"
                disabled={!vacationForm.start || !vacationForm.end || vacationForm.end < vacationForm.start}
                onClick={() => {
                  saveEmployeeVacation(vacationTarget.id, vacationForm.start, vacationForm.end);
                  setVacationTarget(null);
                }}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg text-xs font-semibold text-white bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 disabled:cursor-not-allowed"
              >
                <Palmtree className="h-3.5 w-3.5" />
                <span>Salvar férias</span>
              </button>
            </>
          )
        }
      >
        {vacationTarget && (
          <div className="space-y-4">
            <div className="p-3 rounded-lg bg-emerald-50 border border-emerald-200 text-[11px] text-emerald-900 leading-relaxed">
              Ao salvar, o gestor responsável recebe uma notificação no portal e as datas aparecem na
              agenda de férias da equipe.
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">Data de início</label>
                <input
                  type="date"
                  value={vacationForm.start}
                  onChange={(e) => setVacationForm((p) => ({ ...p, start: e.target.value }))}
                  className="w-full h-9 px-3 rounded-lg border border-slate-300 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">Data de retorno</label>
                <input
                  type="date"
                  value={vacationForm.end}
                  min={vacationForm.start || undefined}
                  onChange={(e) => setVacationForm((p) => ({ ...p, end: e.target.value }))}
                  className="w-full h-9 px-3 rounded-lg border border-slate-300 text-sm"
                />
              </div>
            </div>
            {vacationForm.start && vacationForm.end && vacationForm.end >= vacationForm.start && (
              <p className="text-xs text-slate-600">
                Total de{' '}
                <span className="font-semibold text-emerald-700">
                  {Math.round(
                    (new Date(`${vacationForm.end}T00:00:00`).getTime() -
                      new Date(`${vacationForm.start}T00:00:00`).getTime()) /
                      86400000
                  ) + 1}{' '}
                  dias
                </span>{' '}
                de afastamento.
              </p>
            )}
          </div>
        )}
      </Modal>
    </div>
  );
};
