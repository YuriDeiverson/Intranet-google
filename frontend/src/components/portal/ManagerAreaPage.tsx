import React, { useState } from 'react';
import {
  AlertCircle,
  Award,
  Cake,
  CalendarClock,
  Send,
  Users,
} from 'lucide-react';
import { useIntranet } from '../../context/IntranetContext';
import { Avatar } from '../shared/Avatar';
import { Modal } from '../shared/Modal';
import { Employee } from '../../types/intranet';
import { PaginationBar } from '../shared/PaginationBar';
import { formatVacationShort, hasVacation } from '../../utils/vacation';

export const ManagerAreaPage: React.FC = () => {
  const {
    employees,
    currentUser,
    portalConfig,
    openEmployeeProfile,
    sendBirthdayWish,
  } = useIntranet();

  const [wishTarget, setWishTarget] = useState<Employee | null>(null);
  const [wishText, setWishText] = useState('');
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);

  // Show direct team or whole active list if Mariana/admin demos manager view
  const team = employees.filter(
    (e) => e.active && (e.managerId === 'emp-2' || e.id === 'emp-8' || e.id === 'emp-10')
  );
  const birthdays = team.filter((e) => e.birthday.startsWith('12-'));
  const tenureMilestones = team.filter((e) => e.hireDate.endsWith('-12-22'));
  const probationList = employees.filter((e) => e.active && e.probationEndsAt);
  const vacationList = team.filter((e) => hasVacation(e));

  const totalPages = Math.max(1, Math.ceil(team.length / pageSize));
  const safePage = Math.min(page, totalPages);
  const pagedTeam = team.slice((safePage - 1) * pageSize, safePage * pageSize);

  const kpis = [
    { label: 'Colaboradores na equipe', value: team.length, icon: Users, note: 'Unidades ativas' },
    { label: 'Aniversariantes do mês', value: birthdays.length, icon: Cake, note: 'Dezembro' },
    { label: 'Períodos de experiência', value: probationList.length, icon: AlertCircle, note: 'Acompanhamento 90 dias' },
    { label: 'Férias programadas', value: vacationList.length, icon: CalendarClock, note: 'Jan–Fev 2027' },
  ];

  return (
    <div className="space-y-6">
      {/* KPI Row */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {kpis.map((k) => {
          const Icon = k.icon;
          return (
            <div key={k.label} className="bg-white border border-slate-200 rounded-xl p-5">
              <div className="flex items-center justify-between mb-3">
                <span className="text-xs font-medium text-slate-500">{k.label}</span>
                <Icon className="h-4 w-4 text-slate-400" />
              </div>
              <p className="font-display text-3xl font-bold text-slate-900 tabular-nums">
                {k.value}
              </p>
              <p className="text-xs text-slate-500 mt-1">{k.note}</p>
            </div>
          );
        })}
      </div>

      {/* Alerts Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <section className="bg-white border border-slate-200 rounded-xl p-5">
          <div className="flex items-center justify-between mb-4">
            <h2 className="font-display text-base font-semibold text-slate-900">
              Aniversários e tempo de casa
            </h2>
            <Award className="h-4 w-4 text-slate-400" />
          </div>
          <div className="divide-y divide-slate-100">
            {birthdays.slice(0, 5).map((emp) => (
              <div key={`b-${emp.id}`} className="py-3 first:pt-0 last:pb-0 flex items-center justify-between gap-3">
                <div className="flex items-center gap-3 min-w-0">
                  <Avatar employee={emp} size="sm" />
                  <div className="min-w-0">
                    <p className="text-sm font-medium text-slate-900 truncate">{emp.name}</p>
                    <p className="text-xs text-slate-500">
                      Aniversário em {emp.birthdayLabel} · {emp.unit}
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setWishTarget(emp);
                    setWishText(`Parabéns pelo seu dia, ${emp.name.split(' ')[0]}! Obrigado pela dedicação ao nosso time.`);
                  }}
                  className="px-3 py-1.5 rounded-lg border border-slate-200 text-xs font-medium text-slate-700 hover:bg-slate-50 shrink-0"
                >
                  Enviar mensagem
                </button>
              </div>
            ))}
            {tenureMilestones.slice(0, 4).map((emp) => (
              <div key={`t-${emp.id}`} className="py-3 last:pb-0 flex items-center justify-between gap-3">
                <div className="flex items-center gap-3 min-w-0">
                  <Avatar employee={emp} size="sm" />
                  <div className="min-w-0">
                    <p className="text-sm font-medium text-slate-900 truncate">{emp.name}</p>
                    <p className="text-xs text-slate-500">
                      Completa <strong className="text-slate-800">{emp.tenureLabel}</strong> de empresa
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => openEmployeeProfile(emp.id)}
                  className="text-xs font-medium text-blue-700 hover:underline shrink-0"
                >
                  Ver perfil
                </button>
              </div>
            ))}
          </div>
        </section>

        <section className="bg-white border border-slate-200 rounded-xl p-5">
          <div className="flex items-center justify-between mb-4">
            <h2 className="font-display text-base font-semibold text-slate-900">
              Experiência e próximas férias
            </h2>
            <CalendarClock className="h-4 w-4 text-slate-400" />
          </div>
          <div className="divide-y divide-slate-100">
            {probationList.slice(0, 5).map((emp) => (
              <div key={`p-${emp.id}`} className="py-3 first:pt-0 flex items-center justify-between gap-3">
                <div className="flex items-center gap-3 min-w-0">
                  <Avatar employee={emp} size="sm" />
                  <div className="min-w-0">
                    <p className="text-sm font-medium text-slate-900 truncate">{emp.name}</p>
                    <p className="text-xs text-amber-700 font-medium">
                      Fim da experiência em {emp.probationEndsAt}
                    </p>
                  </div>
                </div>
                <span className="text-xs text-slate-500 shrink-0">{emp.unit}</span>
              </div>
            ))}
            {vacationList.slice(0, 5).map((emp) => (
              <div key={`v-${emp.id}`} className="py-3 last:pb-0 flex items-center justify-between gap-3">
                <div className="flex items-center gap-3 min-w-0">
                  <Avatar employee={emp} size="sm" />
                  <div className="min-w-0">
                    <p className="text-sm font-medium text-slate-900 truncate">{emp.name}</p>
                    <p className="text-xs text-slate-500 tabular-nums">
                      Férias: {formatVacationShort(emp)}
                    </p>
                  </div>
                </div>
                <span className="text-xs text-slate-500 shrink-0">{emp.department}</span>
              </div>
            ))}
          </div>
        </section>
      </div>

      {/* Team Table */}
      <section className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-100">
          <h2 className="font-display text-base font-semibold text-slate-900">
            Membros da equipe ({team.length})
          </h2>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50 text-xs font-medium text-slate-500">
                <th className="py-3 px-4">Colaborador</th>
                <th className="py-3 px-4">Cargo</th>
                <th className="py-3 px-4">Unidade</th>
                <th className="py-3 px-4">Tempo de casa</th>
                <th className="py-3 px-4 text-right">Ação</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-sm">
              {pagedTeam.map((emp) => (
                <tr key={emp.id} className="hover:bg-slate-50">
                  <td className="py-2.5 px-4">
                    <div className="flex items-center gap-2.5">
                      <Avatar employee={emp} size="sm" />
                      <span className="font-medium text-slate-900 whitespace-nowrap">{emp.name}</span>
                    </div>
                  </td>
                  <td className="py-2.5 px-4 text-slate-600 whitespace-nowrap">{emp.role}</td>
                  <td className="py-2.5 px-4 text-slate-600 whitespace-nowrap">{emp.unit}</td>
                  <td className="py-2.5 px-4 text-slate-600 tabular-nums whitespace-nowrap">
                    {emp.tenureLabel}
                  </td>
                  <td className="py-2.5 px-4 text-right">
                    <button
                      type="button"
                      onClick={() => openEmployeeProfile(emp.id)}
                      className="text-xs font-semibold text-blue-700 hover:underline whitespace-nowrap"
                    >
                      Ver perfil
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <div className="px-5 py-3 border-t border-slate-100">
          <PaginationBar
            currentPage={safePage}
            totalItems={team.length}
            pageSize={pageSize}
            onPageChange={setPage}
            onPageSizeChange={setPageSize}
            pageSizeOptions={[10, 20, 40]}
            itemLabel="membros da equipe"
          />
        </div>
      </section>

      <Modal
        open={!!wishTarget}
        onClose={() => setWishTarget(null)}
        title={wishTarget ? `Mensagem para ${wishTarget.name}` : ''}
        footer={
          <>
            <button
              type="button"
              onClick={() => setWishTarget(null)}
              className="px-4 py-2 rounded-lg border border-slate-200 text-xs font-medium text-slate-700"
            >
              Cancelar
            </button>
            <button
              type="button"
              onClick={() => {
                if (wishTarget && wishText.trim()) {
                  sendBirthdayWish(wishTarget.id, wishText);
                  setWishTarget(null);
                }
              }}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg text-xs font-semibold text-white"
              style={{ backgroundColor: portalConfig.accentColor }}
            >
              <Send className="h-3.5 w-3.5" />
              <span>Enviar</span>
            </button>
          </>
        }
      >
        <textarea
          rows={4}
          value={wishText}
          onChange={(e) => setWishText(e.target.value)}
          className="w-full rounded-lg border border-slate-300 p-3 text-sm focus:outline-none focus:border-blue-600"
        />
      </Modal>
    </div>
  );
};
