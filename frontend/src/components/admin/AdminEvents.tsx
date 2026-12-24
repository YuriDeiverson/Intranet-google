import React, { useEffect, useMemo, useState } from 'react';
import { CheckCircle2, Edit3, Plus, Search, Trash2, XCircle } from 'lucide-react';
import { useIntranet } from '../../context/IntranetContext';
import { MEETING_ROOMS } from '../../data/mockData';
import {
  CorporateEvent,
  EventCategory,
  HolidayItem,
  HolidayScope,
  OperationMode,
} from '../../types/intranet';
import {
  ALL_HOLIDAY_CITIES,
  HOLIDAY_CITIES,
  HOLIDAY_STATES,
  SCOPE_LABELS,
  SCOPE_SHORT_LABELS,
  formatHolidayCoverage,
  formatOperationSummary,
  holidayAppliesToState,
} from '../../utils/holidays';
import { Modal } from '../shared/Modal';
import { PeriodFilter, PeriodSelection, dateInPeriod } from '../shared/PeriodFilter';

export const AdminEvents: React.FC = () => {
  const {
    events,
    holidays,
    reservations,
    portalConfig,
    saveEvent,
    deleteEvent,
    saveHoliday,
    deleteHoliday,
    updateReservationStatus,
    rejectReservation,
    deleteReservation,
    getEmployeeById,
  } = useIntranet();

  const [tab, setTab] = useState<'feriados' | 'eventos'>('feriados');
  const [editing, setEditing] = useState<CorporateEvent | null>(null);
  const [editingHoliday, setEditingHoliday] = useState<HolidayItem | null>(null);
  const [rejectTarget, setRejectTarget] = useState<string | null>(null);
  const [rejectReason, setRejectReason] = useState('');
  const [holidayUnitQuery, setHolidayUnitQuery] = useState('');
  const [holidayUnitUf, setHolidayUnitUf] = useState<string>('todas');

  const holidayUnitUfs = useMemo(() => {
    const ufs = new Set<string>();
    portalConfig.units.forEach((u) => {
      const m = u.match(/\(([^)]+)\)\s*$/);
      if (m) ufs.add(m[1]);
    });
    return Array.from(ufs).sort();
  }, [portalConfig.units]);

  const filteredHolidayUnits = useMemo(() => {
    const q = holidayUnitQuery.trim().toLowerCase();
    return portalConfig.units.filter((u) => {
      if (holidayUnitUf !== 'todas') {
        const m = u.match(/\(([^)]+)\)\s*$/);
        if (m?.[1] !== holidayUnitUf) return false;
      }
      if (q && !u.toLowerCase().includes(q)) return false;
      return true;
    });
  }, [portalConfig.units, holidayUnitQuery, holidayUnitUf]);

  useEffect(() => {
    setHolidayUnitQuery('');
    setHolidayUnitUf('todas');
  }, [editingHoliday?.id]);

  const [holidaySearch, setHolidaySearch] = useState('');
  const [holidayScopeFilter, setHolidayScopeFilter] = useState<'todos' | HolidayScope>('todos');
  const [holidayStateFilter, setHolidayStateFilter] = useState<string>('todos');
  const [holidayPeriod, setHolidayPeriod] = useState<PeriodSelection | null>(null);
  const [eventPeriod, setEventPeriod] = useState<PeriodSelection | null>(null);

  const openNewEvent = () => {
    setEditing({
      id: `evt-${Date.now()}`,
      title: '',
      category: 'Treinamento',
      date: '2026-12-29',
      startTime: '10:00',
      endTime: '11:30',
      location: 'Auditório Central',
      unit: portalConfig.units[0],
      description: '',
      organizer: 'Comunicação Interna',
      attendeesCount: 0,
      confirmedByMe: false,
      audienceLabel: 'Toda a empresa',
    });
  };

  const openNewHoliday = () => {
    setEditingHoliday({
      id: `hol-${Date.now()}`,
      title: '',
      date: '2026-12-26',
      scope: 'facultativo',
      states: [],
      cities: [],
      affectedUnits: [],
      operationMode: 'horario_especial',
      specialHours: '08:00 às 13:00',
      dpNote: '',
      publishedByDp: true,
    });
  };

  const filteredHolidays = useMemo(() => {
    return [...holidays]
      .sort((a, b) => a.date.localeCompare(b.date))
      .filter((h) => {
        if (holidayScopeFilter !== 'todos' && h.scope !== holidayScopeFilter) return false;
        if (holidayStateFilter !== 'todos' && !holidayAppliesToState(h, holidayStateFilter)) return false;
        if (!dateInPeriod(h.date, holidayPeriod)) return false;
        if (holidaySearch.trim()) {
          const q = holidaySearch.toLowerCase();
          return (
            h.title.toLowerCase().includes(q) ||
            formatHolidayCoverage(h).toLowerCase().includes(q) ||
            (h.dpNote || '').toLowerCase().includes(q)
          );
        }
        return true;
      });
  }, [holidays, holidayScopeFilter, holidayStateFilter, holidayPeriod, holidaySearch]);

  const toggleInArray = (list: string[], value: string) =>
    list.includes(value) ? list.filter((i) => i !== value) : [...list, value];

  const availableCitiesForForm = editingHoliday
    ? editingHoliday.states.length > 0
      ? editingHoliday.states.flatMap((uf) => HOLIDAY_CITIES[uf] || [])
      : ALL_HOLIDAY_CITIES
    : [];

  return (
    <div className="space-y-6">
      <div className="bg-white rounded-2xl p-5 sm:p-6 border border-slate-200">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h1 className="font-display text-2xl font-bold text-slate-900 tracking-tight">
              Calendário, feriados e salas
            </h1>
            <p className="text-sm text-slate-600 mt-1">
              Gerencie feriados nacionais/estaduais/municipais, pontos facultativos e o funcionamento das lojas. Tudo reflete imediatamente na agenda dos colaboradores.
            </p>
          </div>
          <button
            type="button"
            onClick={tab === 'feriados' ? openNewHoliday : openNewEvent}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg text-xs font-semibold text-white bg-red-600 hover:bg-red-700 transition-colors whitespace-nowrap shrink-0"
          >
            <Plus className="h-3.5 w-3.5" />
            <span>{tab === 'feriados' ? 'Novo feriado / facultativo' : 'Criar evento'}</span>
          </button>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex flex-wrap items-center gap-1 border-b border-slate-200">
        <button
          type="button"
          onClick={() => setTab('feriados')}
          className={`px-3.5 py-2.5 text-xs sm:text-sm font-medium border-b-2 transition-colors whitespace-nowrap -mb-px ${
            tab === 'feriados'
              ? 'border-blue-700 text-slate-900'
              : 'border-transparent text-slate-500 hover:text-slate-800'
          }`}
        >
          Feriados e funcionamento ({holidays.length})
        </button>
        <button
          type="button"
          onClick={() => setTab('eventos')}
          className={`px-3.5 py-2.5 text-xs sm:text-sm font-medium border-b-2 transition-colors whitespace-nowrap -mb-px ${
            tab === 'eventos'
              ? 'border-blue-700 text-slate-900'
              : 'border-transparent text-slate-500 hover:text-slate-800'
          }`}
        >
          Eventos e salas ({events.length})
        </button>
      </div>

      {tab === 'feriados' ? (
        <section className="bg-white border border-slate-200 rounded-xl overflow-hidden">
          <div className="px-5 py-4 border-b border-slate-200 bg-slate-50 flex flex-col lg:flex-row lg:items-center justify-between gap-3">
            <div className="relative flex-1 max-w-sm">
              <Search className="h-3.5 w-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={holidaySearch}
                onChange={(e) => setHolidaySearch(e.target.value)}
                placeholder="Buscar feriado, cidade ou orientação..."
                className="w-full h-9 pl-8 pr-3 rounded-lg border border-slate-200 bg-white text-xs focus:outline-none focus:border-blue-600"
              />
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <select
                aria-label="Filtrar por tipo de feriado"
                value={holidayScopeFilter}
                onChange={(e) => setHolidayScopeFilter(e.target.value as 'todos' | HolidayScope)}
                className="h-9 px-3 rounded-lg border border-slate-200 bg-white text-xs text-slate-700"
              >
                <option value="todos">Todos os tipos</option>
                <option value="nacional">Nacional</option>
                <option value="estadual">Estadual</option>
                <option value="municipal">Municipal</option>
                <option value="facultativo">Ponto facultativo</option>
              </select>
              <select
                aria-label="Filtrar por estado"
                value={holidayStateFilter}
                onChange={(e) => setHolidayStateFilter(e.target.value)}
                className="h-9 px-3 rounded-lg border border-slate-200 bg-white text-xs text-slate-700"
              >
                <option value="todos">Todos os estados</option>
                {HOLIDAY_STATES.map((uf) => (
                  <option key={uf} value={uf}>
                    Estado: {uf}
                  </option>
                ))}
              </select>
              <PeriodFilter value={holidayPeriod} onChange={setHolidayPeriod} allowAll={true} />
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-200 text-xs font-medium text-slate-500">
                  <th className="py-3 px-4 whitespace-nowrap">Data</th>
                  <th className="py-3 px-4">Feriado / Data</th>
                  <th className="py-3 px-4 whitespace-nowrap">Tipo</th>
                  <th className="py-3 px-4">Abrangência</th>
                  <th className="py-3 px-4 whitespace-nowrap">Funcionamento (DP)</th>
                  <th className="py-3 px-4 text-right whitespace-nowrap">Ações</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-sm">
                {filteredHolidays.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="py-10 text-center text-sm text-slate-500">
                      Nenhum feriado ou ponto facultativo encontrado para este filtro.
                    </td>
                  </tr>
                ) : (
                  filteredHolidays.map((h) => (
                    <tr key={h.id} className="hover:bg-slate-50">
                      <td className="py-3 px-4 font-mono text-xs text-slate-700 tabular-nums whitespace-nowrap">
                        {h.date.split('-').reverse().join('/')}
                      </td>
                      <td className="py-3 px-4">
                        <p className="font-medium text-slate-900">{h.title}</p>
                        {h.dpNote && (
                          <p className="text-[11px] text-slate-500 max-w-md truncate mt-0.5">
                            {h.dpNote}
                          </p>
                        )}
                      </td>
                      <td className="py-3 px-4 text-xs text-slate-600 whitespace-nowrap">
                        {SCOPE_SHORT_LABELS[h.scope]}
                      </td>
                      <td className="py-3 px-4 text-xs text-slate-600">
                        {formatHolidayCoverage(h)}
                      </td>
                      <td className="py-3 px-4 text-xs whitespace-nowrap">
                        <span
                          className={`font-semibold ${
                            h.operationMode === 'fechado'
                              ? 'text-rose-700'
                              : h.operationMode === 'horario_especial'
                              ? 'text-amber-700'
                              : 'text-emerald-700'
                          }`}
                        >
                          {formatOperationSummary(h)}
                        </span>
                      </td>
                      <td className="py-3 px-4 text-right whitespace-nowrap">
                        <button
                          type="button"
                          onClick={() => setEditingHoliday({ ...h })}
                          aria-label={`Editar ${h.title}`}
                          className="p-1.5 rounded text-slate-500 hover:text-slate-900 hover:bg-slate-100"
                        >
                          <Edit3 className="h-4 w-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => deleteHoliday(h.id)}
                          aria-label={`Remover ${h.title}`}
                          className="p-1.5 rounded text-slate-400 hover:text-rose-700 hover:bg-rose-50"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </section>
      ) : (
        <div className="space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
            <p className="text-xs text-slate-500 tabular-nums">
              {events.filter((e) => dateInPeriod(e.date, eventPeriod)).length} evento(s) e{' '}
              {reservations.filter((r) => dateInPeriod(r.date, eventPeriod)).length} reserva(s) no período selecionado
            </p>
            <PeriodFilter value={eventPeriod} onChange={setEventPeriod} allowAll={true} />
          </div>
          {/* Events Table */}
          <section className="bg-white border border-slate-200 rounded-xl overflow-hidden">
            <div className="px-5 py-3.5 border-b border-slate-200 bg-slate-50">
              <h2 className="text-xs font-semibold text-slate-800">
                Eventos programados ({events.filter((e) => dateInPeriod(e.date, eventPeriod)).length})
              </h2>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-slate-200 text-xs font-medium text-slate-500">
                    <th className="py-3 px-4">Evento</th>
                    <th className="py-3 px-4">Categoria</th>
                    <th className="py-3 px-4">Data e hora</th>
                    <th className="py-3 px-4">Local</th>
                    <th className="py-3 px-4 text-right">Confirmados</th>
                    <th className="py-3 px-4 text-right">Ações</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 text-sm">
                  {events.filter((e) => dateInPeriod(e.date, eventPeriod)).length === 0 ? (
                    <tr>
                      <td colSpan={6} className="py-10 text-center text-sm text-slate-500">
                        Nenhum evento programado para o período selecionado.
                      </td>
                    </tr>
                  ) : (
                    events.filter((e) => dateInPeriod(e.date, eventPeriod)).map((evt) => (
                      <tr key={evt.id} className="hover:bg-slate-50">
                        <td className="py-3 px-4 font-medium text-slate-900">{evt.title}</td>
                        <td className="py-3 px-4 text-xs text-slate-600 whitespace-nowrap">{evt.category}</td>
                        <td className="py-3 px-4 text-xs text-slate-600 tabular-nums whitespace-nowrap">
                          {evt.date.split('-').reverse().join('/')} · {evt.startTime}–{evt.endTime}
                        </td>
                        <td className="py-3 px-4 text-xs text-slate-600">{evt.location}</td>
                        <td className="py-3 px-4 text-right font-mono text-xs tabular-nums text-slate-700">
                          {evt.attendeesCount}
                        </td>
                        <td className="py-3 px-4 text-right whitespace-nowrap">
                          <button
                            type="button"
                            onClick={() => setEditing({ ...evt })}
                            className="p-1.5 rounded text-slate-500 hover:text-slate-900 hover:bg-slate-100"
                          >
                            <Edit3 className="h-4 w-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() => deleteEvent(evt.id)}
                            className="p-1.5 rounded text-slate-400 hover:text-rose-700 hover:bg-rose-50"
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </section>

          {/* Reservations Management */}
          <section className="bg-white border border-slate-200 rounded-xl overflow-hidden">
            <div className="px-5 py-3.5 border-b border-slate-200 bg-slate-50">
              <h2 className="text-xs font-semibold text-slate-800">
                Reservas de salas e auditórios ({reservations.filter((r) => dateInPeriod(r.date, eventPeriod)).length})
              </h2>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-slate-200 text-xs font-medium text-slate-500">
                    <th className="py-3 px-4">Reserva</th>
                    <th className="py-3 px-4">Sala</th>
                    <th className="py-3 px-4">Data e horário</th>
                    <th className="py-3 px-4">Solicitante</th>
                    <th className="py-3 px-4">Status</th>
                    <th className="py-3 px-4 text-right">Ações</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 text-sm">
                  {reservations.filter((r) => dateInPeriod(r.date, eventPeriod)).length === 0 ? (
                    <tr>
                      <td colSpan={6} className="py-10 text-center text-sm text-slate-500">
                        Nenhuma reserva de sala encontrada para o período selecionado.
                      </td>
                    </tr>
                  ) : reservations.filter((r) => dateInPeriod(r.date, eventPeriod)).map((res) => {
                    const room = MEETING_ROOMS.find((r) => r.id === res.roomId);
                    const emp = getEmployeeById(res.requesterId);
                    return (
                      <tr key={res.id} className="hover:bg-slate-50">
                        <td className="py-3 px-4 font-medium text-slate-900">{res.title}</td>
                        <td className="py-3 px-4 text-xs text-slate-600">{room?.name}</td>
                        <td className="py-3 px-4 text-xs text-slate-600 tabular-nums whitespace-nowrap">
                          {res.date.split('-').reverse().join('/')} · {res.startTime}–{res.endTime}
                        </td>
                        <td className="py-3 px-4 text-xs text-slate-600">
                          {emp?.name}
                          {res.requestedAt && (
                            <p className="text-[10px] text-slate-400 mt-0.5 tabular-nums">
                              Pedido em {new Date(res.requestedAt).toLocaleString('pt-BR', {
                                day: '2-digit',
                                month: '2-digit',
                                hour: '2-digit',
                                minute: '2-digit',
                                second: '2-digit',
                              })}
                            </p>
                          )}
                        </td>
                        <td className="py-3 px-4 text-xs font-semibold">
                          <span
                            className={
                              res.status === 'confirmada'
                                ? 'text-emerald-700'
                                : res.status === 'recusada'
                                ? 'text-rose-700'
                                : 'text-amber-700'
                            }
                          >
                            {res.status === 'confirmada'
                              ? 'Confirmada'
                              : res.status === 'recusada'
                              ? 'Recusada'
                              : 'Pendente'}
                          </span>
                          {res.status === 'recusada' && res.rejectReason && (
                            <p className="text-[10px] font-normal text-slate-500 mt-0.5 max-w-[180px] truncate" title={res.rejectReason}>
                              Motivo: {res.rejectReason}
                            </p>
                          )}
                        </td>
                        <td className="py-3 px-4 text-right whitespace-nowrap">
                          {res.status === 'pendente' && (
                            <>
                              <button
                                type="button"
                                onClick={() => updateReservationStatus(res.id, 'confirmada')}
                                className="inline-flex items-center gap-1 px-2.5 py-1 rounded text-xs font-semibold text-emerald-700 hover:bg-emerald-50 mr-1"
                              >
                                <CheckCircle2 className="h-3.5 w-3.5" />
                                <span>Aprovar</span>
                              </button>
                              <button
                                type="button"
                                onClick={() => {
                                  setRejectTarget(res.id);
                                  setRejectReason('');
                                }}
                                className="inline-flex items-center gap-1 px-2.5 py-1 rounded text-xs font-semibold text-rose-700 hover:bg-rose-50 mr-1"
                              >
                                <XCircle className="h-3.5 w-3.5" />
                                <span>Recusar</span>
                              </button>
                            </>
                          )}
                          <button
                            type="button"
                            onClick={() => deleteReservation(res.id)}
                            className="p-1.5 rounded text-slate-400 hover:text-rose-700 hover:bg-rose-50"
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </section>
        </div>
      )}

      {/* Holiday Create / Edit Modal */}
      <Modal
        open={!!editingHoliday}
        onClose={() => setEditingHoliday(null)}
        title={holidays.some((h) => h.id === editingHoliday?.id) ? 'Configurar feriado / ponto facultativo' : 'Novo feriado ou ponto facultativo'}
        subtitle="Defina se as lojas fecham, abrem em horário especial ou seguem expediente normal."
        maxWidthClass="max-w-xl"
        footer={
          editingHoliday && (
            <>
              <button
                type="button"
                onClick={() => setEditingHoliday(null)}
                className="px-4 py-2 rounded-lg border border-slate-200 text-xs font-medium text-slate-700"
              >
                Cancelar
              </button>
              <button
                type="button"
                onClick={() => {
                  if (!editingHoliday.title.trim()) return;
                  saveHoliday(editingHoliday);
                  setEditingHoliday(null);
                }}
                className="px-4 py-2 rounded-lg text-xs font-semibold text-white"
                style={{ backgroundColor: portalConfig.accentColor }}
              >
                Salvar e atualizar agenda
              </button>
            </>
          )
        }
      >
        {editingHoliday && (
          <div className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div className="sm:col-span-2">
                <label className="block text-xs font-medium text-slate-700 mb-1">Nome da data</label>
                <input
                  type="text"
                  value={editingHoliday.title}
                  onChange={(e) => setEditingHoliday({ ...editingHoliday, title: e.target.value })}
                  placeholder="Ex.: São João, Emancipação, Emenda de feriado"
                  className="w-full h-9 px-3 rounded-lg border border-slate-300 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">Data</label>
                <input
                  type="date"
                  value={editingHoliday.date}
                  onChange={(e) => setEditingHoliday({ ...editingHoliday, date: e.target.value })}
                  className="w-full h-9 px-2.5 rounded-lg border border-slate-300 text-xs"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">Tipo</label>
                <select
                  value={editingHoliday.scope}
                  onChange={(e) =>
                    setEditingHoliday({ ...editingHoliday, scope: e.target.value as HolidayScope })
                  }
                  className="w-full h-9 px-2.5 rounded-lg border border-slate-300 text-xs bg-white"
                >
                  {(Object.keys(SCOPE_LABELS) as HolidayScope[]).map((sc) => (
                    <option key={sc} value={sc}>
                      {SCOPE_LABELS[sc]}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Funcionamento das lojas
                </label>
                <select
                  value={editingHoliday.operationMode}
                  onChange={(e) =>
                    setEditingHoliday({
                      ...editingHoliday,
                      operationMode: e.target.value as OperationMode,
                    })
                  }
                  className="w-full h-9 px-2.5 rounded-lg border border-slate-300 text-xs bg-white"
                >
                  <option value="fechado">Loja fechada</option>
                  <option value="horario_especial">Horário especial</option>
                  <option value="normal">Expediente normal</option>
                </select>
              </div>
            </div>

            {editingHoliday.operationMode === 'horario_especial' && (
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Horário especial de atendimento
                </label>
                <input
                  type="text"
                  value={editingHoliday.specialHours || ''}
                  onChange={(e) =>
                    setEditingHoliday({ ...editingHoliday, specialHours: e.target.value })
                  }
                  placeholder="Ex.: 08:00 às 13:00"
                  className="w-full h-9 px-3 rounded-lg border border-slate-300 text-sm"
                />
              </div>
            )}

            {editingHoliday.scope !== 'nacional' && (
              <div className="space-y-3 bg-slate-50 border border-slate-200 rounded-xl p-3.5">
                <div>
                  <p className="text-xs font-medium text-slate-700 mb-1.5">
                    Estados atingidos <span className="text-slate-400 font-normal">(vazio = todos)</span>
                  </p>
                  <div className="flex flex-wrap gap-3">
                    {HOLIDAY_STATES.map((uf) => (
                      <label key={uf} className="inline-flex items-center gap-1.5 text-xs text-slate-700">
                        <input
                          type="checkbox"
                          checked={editingHoliday.states.includes(uf)}
                          onChange={() => {
                            const nextStates = toggleInArray(editingHoliday.states, uf);
                            const validCities =
                              nextStates.length > 0
                                ? nextStates.flatMap((s) => HOLIDAY_CITIES[s] || [])
                                : ALL_HOLIDAY_CITIES;
                            setEditingHoliday({
                              ...editingHoliday,
                              states: nextStates,
                              cities: editingHoliday.cities.filter((c) => validCities.includes(c)),
                            });
                          }}
                        />
                        <span>{uf}</span>
                      </label>
                    ))}
                  </div>
                </div>

                <div>
                  <p className="text-xs font-medium text-slate-700 mb-1.5">
                    Cidades atingidas <span className="text-slate-400 font-normal">(vazio = todas do estado)</span>
                  </p>
                  <div className="flex flex-wrap gap-x-4 gap-y-1.5">
                    {availableCitiesForForm.map((city) => (
                      <label key={city} className="inline-flex items-center gap-1.5 text-xs text-slate-700">
                        <input
                          type="checkbox"
                          checked={editingHoliday.cities.includes(city)}
                          onChange={() =>
                            setEditingHoliday({
                              ...editingHoliday,
                              cities: toggleInArray(editingHoliday.cities, city),
                            })
                          }
                        />
                        <span>{city}</span>
                      </label>
                    ))}
                  </div>
                </div>
              </div>
            )}

            <div>
              <div className="flex items-center justify-between mb-1.5">
                <label className="text-xs font-medium text-slate-700">
                  Unidades específicas{' '}
                  <span className="text-slate-400 font-normal">
                    (opcional — sobrescreve estado/cidade)
                  </span>
                </label>
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() =>
                      editingHoliday &&
                      setEditingHoliday({
                        ...editingHoliday,
                        affectedUnits: portalConfig.units.filter((u) =>
                          filteredHolidayUnits.includes(u)
                        ),
                      })
                    }
                    className="text-[10px] font-semibold text-blue-700 hover:underline"
                  >
                    Selecionar filtradas
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      editingHoliday &&
                      setEditingHoliday({ ...editingHoliday, affectedUnits: [] })
                    }
                    className="text-[10px] font-semibold text-slate-500 hover:underline"
                  >
                    Limpar
                  </button>
                </div>
              </div>
              <div className="flex flex-wrap items-center gap-1.5 mb-2">
                <button
                  type="button"
                  onClick={() => setHolidayUnitUf('todas')}
                  className={`px-2 py-1 rounded-md text-[10px] font-semibold border ${
                    holidayUnitUf === 'todas'
                      ? 'bg-slate-900 text-white border-slate-900'
                      : 'bg-white text-slate-600 border-slate-200'
                  }`}
                >
                  Todos os estados
                </button>
                {holidayUnitUfs.map((uf) => (
                  <button
                    key={uf}
                    type="button"
                    onClick={() => setHolidayUnitUf(uf)}
                    className={`px-2 py-1 rounded-md text-[10px] font-semibold border ${
                      holidayUnitUf === uf
                        ? 'bg-slate-900 text-white border-slate-900'
                        : 'bg-white text-slate-600 border-slate-200'
                    }`}
                  >
                    {uf}
                  </button>
                ))}
              </div>
              <div className="relative mb-2">
                <Search className="h-3.5 w-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type="search"
                  value={holidayUnitQuery}
                  onChange={(e) => setHolidayUnitQuery(e.target.value)}
                  placeholder={`Buscar entre ${portalConfig.units.length} unidades...`}
                  className="w-full h-8 pl-8 pr-3 rounded-lg border border-slate-200 text-xs"
                />
              </div>
              <div className="max-h-36 overflow-y-auto border border-slate-200 rounded-lg p-2 grid grid-cols-1 sm:grid-cols-2 gap-1">
                {filteredHolidayUnits.map((u) => (
                  <label key={u} className="inline-flex items-center gap-1.5 text-[11px] text-slate-700">
                    <input
                      type="checkbox"
                      checked={editingHoliday.affectedUnits.includes(u)}
                      onChange={() =>
                        setEditingHoliday({
                          ...editingHoliday,
                          affectedUnits: toggleInArray(editingHoliday.affectedUnits, u),
                        })
                      }
                    />
                    <span className="truncate">{u}</span>
                  </label>
                ))}
                {filteredHolidayUnits.length === 0 && (
                  <p className="text-[11px] text-slate-400 col-span-2 py-2 text-center">
                    Nenhuma unidade encontrada para o filtro.
                  </p>
                )}
              </div>
              {editingHoliday.affectedUnits.length > 0 && (
                <p className="text-[10px] text-slate-500 mt-1.5">
                  {editingHoliday.affectedUnits.length} unidade(s) selecionada(s)
                </p>
              )}
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Orientação do DP (visível para colaboradores e gestores)
              </label>
              <textarea
                rows={2}
                value={editingHoliday.dpNote || ''}
                onChange={(e) => setEditingHoliday({ ...editingHoliday, dpNote: e.target.value })}
                placeholder="Ex.: Volkswagen Maceió fechada; demais lojas em plantão reduzido até 13h."
                className="w-full p-2.5 rounded-lg border border-slate-300 text-sm"
              />
            </div>
          </div>
        )}
      </Modal>

      {/* Event Modal */}
      <Modal
        open={!!editing}
        onClose={() => setEditing(null)}
        title={events.some((e) => e.id === editing?.id) ? 'Editar evento' : 'Criar evento'}
        footer={
          editing && (
            <>
              <button
                type="button"
                onClick={() => setEditing(null)}
                className="px-4 py-2 rounded-lg border border-slate-200 text-xs font-medium text-slate-700"
              >
                Cancelar
              </button>
              <button
                type="button"
                onClick={() => {
                  if (!editing.title.trim()) return;
                  saveEvent(editing);
                  setEditing(null);
                }}
                className="px-4 py-2 rounded-lg text-xs font-semibold text-white"
                style={{ backgroundColor: portalConfig.accentColor }}
              >
                Salvar evento
              </button>
            </>
          )
        }
      >
        {editing && (
          <div className="space-y-3.5">
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Título</label>
              <input
                type="text"
                value={editing.title}
                onChange={(e) => setEditing({ ...editing, title: e.target.value })}
                className="w-full h-9 px-3 rounded-lg border border-slate-300 text-sm"
              />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">Categoria</label>
                <select
                  value={editing.category}
                  onChange={(e) => setEditing({ ...editing, category: e.target.value as EventCategory })}
                  className="w-full h-9 px-2.5 rounded-lg border border-slate-300 text-xs bg-white"
                >
                  {['Treinamento', 'Campanha', 'Reunião', 'Evento Interno', 'Data Comemorativa'].map((c) => (
                    <option key={c}>{c}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">Público-alvo</label>
                <input
                  type="text"
                  value={editing.audienceLabel}
                  onChange={(e) => setEditing({ ...editing, audienceLabel: e.target.value })}
                  className="w-full h-9 px-3 rounded-lg border border-slate-300 text-xs"
                />
              </div>
            </div>
            <div className="grid grid-cols-3 gap-3">
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">Data</label>
                <input
                  type="date"
                  value={editing.date}
                  onChange={(e) => setEditing({ ...editing, date: e.target.value })}
                  className="w-full h-9 px-2.5 rounded-lg border border-slate-300 text-xs"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">Início</label>
                <input
                  type="time"
                  value={editing.startTime}
                  onChange={(e) => setEditing({ ...editing, startTime: e.target.value })}
                  className="w-full h-9 px-2.5 rounded-lg border border-slate-300 text-xs"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">Término</label>
                <input
                  type="time"
                  value={editing.endTime}
                  onChange={(e) => setEditing({ ...editing, endTime: e.target.value })}
                  className="w-full h-9 px-2.5 rounded-lg border border-slate-300 text-xs"
                />
              </div>
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Local</label>
              <input
                type="text"
                value={editing.location}
                onChange={(e) => setEditing({ ...editing, location: e.target.value })}
                className="w-full h-9 px-3 rounded-lg border border-slate-300 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Descrição</label>
              <textarea
                rows={3}
                value={editing.description}
                onChange={(e) => setEditing({ ...editing, description: e.target.value })}
                className="w-full p-2.5 rounded-lg border border-slate-300 text-sm"
              />
            </div>
          </div>
        )}
      </Modal>

      {/* Reject Reservation Modal */}
      <Modal
        open={rejectTarget !== null}
        onClose={() => setRejectTarget(null)}
        title="Recusar reserva de sala"
        subtitle="O colaborador receberá uma notificação com o motivo informado."
        footer={
          <>
            <button
              type="button"
              onClick={() => setRejectTarget(null)}
              className="px-4 py-2 rounded-lg border border-slate-200 text-xs font-medium text-slate-700"
            >
              Cancelar
            </button>
            <button
              type="button"
              disabled={!rejectReason.trim()}
              onClick={() => {
                if (rejectTarget) rejectReservation(rejectTarget, rejectReason.trim());
                setRejectTarget(null);
                setRejectReason('');
              }}
              className="px-4 py-2 rounded-lg text-xs font-semibold text-white bg-rose-700 hover:bg-rose-800 disabled:opacity-40"
            >
              Confirmar recusa
            </button>
          </>
        }
      >
        <div>
          <label className="block text-xs font-medium text-slate-700 mb-1">
            Motivo da recusa (obrigatório)
          </label>
          <textarea
            rows={3}
            value={rejectReason}
            onChange={(e) => setRejectReason(e.target.value)}
            placeholder="Ex.: Sala já comprometida com manutenção no dia solicitado."
            className="w-full p-2.5 rounded-lg border border-slate-300 text-sm"
          />
        </div>
      </Modal>
    </div>
  );
};
