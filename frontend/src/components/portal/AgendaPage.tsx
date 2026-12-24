import React, { useEffect, useMemo, useState } from 'react';
import {
  Calendar as CalendarIcon,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Clock,
  Info,
  MapPin,
  Plus,
  Store,
  Users,
} from 'lucide-react';
import { useIntranet } from '../../context/IntranetContext';
import { MEETING_ROOMS } from '../../data/mockData';
import { CorporateEvent, HolidayItem } from '../../types/intranet';
import {
  HOLIDAY_STATES,
  MONTH_NAMES_PT,
  SCOPE_LABELS,
  SCOPE_SHORT_LABELS,
  formatHolidayCoverage,
  formatOperationSummary,
  getCalendarDayTone,
  holidayAppliesToState,
  holidayAppliesToUnit,
} from '../../utils/holidays';
import { Modal } from '../shared/Modal';

export const AgendaPage: React.FC = () => {
  const {
    events,
    holidays,
    reservations,
    currentUser,
    portalConfig,
    toggleEventRsvp,
    addReservation,
    getEmployeeById,
    agendaFocusEventId,
    setAgendaFocusEventId,
  } = useIntranet();

  const [tab, setTab] = useState<'calendario' | 'salas'>('calendario');
  const [viewYear, setViewYear] = useState(2026);
  const [viewMonth, setViewMonth] = useState(11); // 0-indexed -> 11 = Dezembro 2026
  const [selectedDay, setSelectedDay] = useState<string | null>(null);
  const [scopeFilter, setScopeFilter] = useState<string>('todas'); // 'todas' | 'minha_unidade' | 'UF:AL' | unit name
  const [showEvents, setShowEvents] = useState(true);
  const [showHolidays, setShowHolidays] = useState(true);

  const [selectedEvent, setSelectedEvent] = useState<CorporateEvent | null>(null);
  const [selectedHoliday, setSelectedHoliday] = useState<HolidayItem | null>(null);
  const [reserveModalOpen, setReserveModalOpen] = useState(false);

  const [roomForm, setRoomForm] = useState({
    roomId: MEETING_ROOMS[0].id,
    date: '2026-12-29',
    startTime: '10:00',
    endTime: '11:30',
    title: '',
  });

  useEffect(() => {
    if (!agendaFocusEventId) return;
    const target = events.find((e) => e.id === agendaFocusEventId);
    if (target) {
      setTab('calendario');
      setViewYear(Number(target.date.slice(0, 4)));
      setViewMonth(Number(target.date.slice(5, 7)) - 1);
      setSelectedEvent(target);
    }
    setAgendaFocusEventId(null);
  }, [agendaFocusEventId, events, setAgendaFocusEventId]);

  const currentMonthPrefix = `${viewYear}-${String(viewMonth + 1).padStart(2, '0')}`;
  const daysInMonth = new Date(viewYear, viewMonth + 1, 0).getDate();
  const firstDayWeekday = new Date(viewYear, viewMonth, 1).getDay();
  const weekdays = ['Dom', 'Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb'];

  const calendarCells: (number | null)[] = [
    ...Array.from({ length: firstDayWeekday }, () => null),
    ...Array.from({ length: daysInMonth }, (_, i) => i + 1),
  ];

  const prevMonth = () => {
    setSelectedDay(null);
    if (viewMonth === 0) {
      setViewYear((y) => Math.max(2026, y - 1));
      setViewMonth(11);
    } else {
      setViewMonth((m) => m - 1);
    }
  };

  const nextMonth = () => {
    setSelectedDay(null);
    if (viewMonth === 11) {
      setViewYear((y) => Math.min(2027, y + 1));
      setViewMonth(0);
    } else {
      setViewMonth((m) => m + 1);
    }
  };

  const filteredHolidays = useMemo(() => {
    if (!showHolidays) return [];
    return holidays.filter((h) => {
      if (scopeFilter === 'todas') return true;
      if (scopeFilter === 'minha_unidade') return holidayAppliesToUnit(h, currentUser.unit);
      if (scopeFilter.startsWith('UF:')) {
        return holidayAppliesToState(h, scopeFilter.replace('UF:', ''));
      }
      return holidayAppliesToUnit(h, scopeFilter);
    });
  }, [holidays, showHolidays, scopeFilter, currentUser.unit]);

  const filteredEvents = useMemo(() => {
    if (!showEvents) return [];
    return events.filter((e) => {
      if (scopeFilter === 'todas') return true;
      if (scopeFilter === 'minha_unidade') {
        return (
          e.unit === currentUser.unit ||
          e.audienceLabel.toLowerCase().includes('toda a empresa')
        );
      }
      if (scopeFilter.startsWith('UF:')) {
        const uf = scopeFilter.replace('UF:', '');
        return e.unit.includes(`(${uf})`) || e.audienceLabel.toLowerCase().includes('toda a empresa');
      }
      return e.unit === scopeFilter || e.audienceLabel.toLowerCase().includes('toda a empresa');
    });
  }, [events, showEvents, scopeFilter, currentUser.unit]);

  const getHolidaysForDate = (iso: string) => filteredHolidays.filter((h) => h.date === iso);
  const getEventsForDate = (iso: string) => filteredEvents.filter((e) => e.date === iso);

  const displayedHolidays = (selectedDay
    ? getHolidaysForDate(selectedDay)
    : filteredHolidays.filter((h) => h.date.startsWith(currentMonthPrefix))
  ).sort((a, b) => a.date.localeCompare(b.date));

  const displayedEvents = (selectedDay
    ? getEventsForDate(selectedDay)
    : filteredEvents.filter((e) => e.date.startsWith(currentMonthPrefix))
  ).sort((a, b) => a.date.localeCompare(b.date));

  const liveSelectedEvent = selectedEvent
    ? events.find((e) => e.id === selectedEvent.id) || null
    : null;

  const liveSelectedHoliday = selectedHoliday
    ? holidays.find((h) => h.id === selectedHoliday.id) || null
    : null;

  const monthHolidaysCount = filteredHolidays.filter((h) => h.date.startsWith(currentMonthPrefix)).length;

  const handleBookRoom = (e: React.FormEvent) => {
    e.preventDefault();
    if (!roomForm.title.trim()) return;
    const ok = addReservation(roomForm);
    if (!ok) return;
    setRoomForm((prev) => ({ ...prev, title: '' }));
    setReserveModalOpen(false);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-end gap-4">
        <div className="flex flex-wrap items-center gap-2 w-full sm:w-auto self-start sm:self-auto">
          <div className="flex items-center gap-1 p-1 bg-slate-200/70 rounded-lg">
            <button
              type="button"
              onClick={() => setTab('calendario')}
              className={`px-3 py-1.5 rounded-md text-xs font-medium whitespace-nowrap ${
                tab === 'calendario' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600'
              }`}
            >
              Calendário
            </button>
            <button
              type="button"
              onClick={() => setTab('salas')}
              className={`px-3 py-1.5 rounded-md text-xs font-medium whitespace-nowrap ${
                tab === 'salas' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600'
              }`}
            >
              Reserva de salas
            </button>
          </div>
          {tab === 'salas' && (
            <button
              type="button"
              onClick={() => setReserveModalOpen(true)}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-semibold text-white whitespace-nowrap shrink-0"
              style={{ backgroundColor: portalConfig.accentColor }}
            >
              <Plus className="h-3.5 w-3.5" />
              <span>Reservar sala</span>
            </button>
          )}
        </div>
      </div>

      {tab === 'calendario' ? (
        <div className="space-y-4">
          {/* Scope & Layer Filter Bar */}
          <div className="bg-white border border-slate-200 rounded-xl p-3.5 flex flex-col lg:flex-row lg:items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-2 min-w-0">
              <div className="flex items-center gap-1 bg-slate-100 p-1 rounded-lg">
                <button
                  type="button"
                  onClick={() => setScopeFilter('todas')}
                  className={`px-2.5 py-1 rounded-md text-xs font-medium whitespace-nowrap ${
                    scopeFilter === 'todas' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600'
                  }`}
                >
                  Todas as lojas
                </button>
                <button
                  type="button"
                  onClick={() => setScopeFilter('minha_unidade')}
                  className={`px-2.5 py-1 rounded-md text-xs font-medium whitespace-nowrap ${
                    scopeFilter === 'minha_unidade' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600'
                  }`}
                >
                  Minha unidade
                </button>
              </div>
              <select
                aria-label="Filtrar calendário por estado ou loja"
                value={scopeFilter}
                onChange={(e) => setScopeFilter(e.target.value)}
                className="h-8 px-2.5 rounded-lg border border-slate-200 bg-white text-xs text-slate-700 max-w-full sm:max-w-[260px]"
              >
                <option value="todas">Grupo JRCA — Todas as unidades</option>
                <option value="minha_unidade">Minha unidade ({currentUser.unit})</option>
                <optgroup label="Por estado">
                  {HOLIDAY_STATES.map((uf) => (
                    <option key={uf} value={`UF:${uf}`}>
                      Estado: {uf}
                    </option>
                  ))}
                </optgroup>
                <optgroup label="Por unidade">
                  {portalConfig.units.map((u) => (
                    <option key={u} value={u}>
                      {u}
                    </option>
                  ))}
                </optgroup>
              </select>
            </div>

            <div className="flex flex-wrap items-center gap-3 text-xs text-slate-700">
              <label className="inline-flex items-center gap-1.5 cursor-pointer select-none">
                <input
                  type="checkbox"
                  checked={showHolidays}
                  onChange={(e) => setShowHolidays(e.target.checked)}
                />
                <span>Feriados e facultativos ({monthHolidaysCount})</span>
              </label>
              <label className="inline-flex items-center gap-1.5 cursor-pointer select-none">
                <input
                  type="checkbox"
                  checked={showEvents}
                  onChange={(e) => setShowEvents(e.target.checked)}
                />
                <span>Eventos internos</span>
              </label>
            </div>
          </div>

          <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
            {/* Monthly Grid */}
            <section className="xl:col-span-7 bg-white border border-slate-200 rounded-xl p-3 sm:p-5 min-w-0">
              <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={prevMonth}
                    disabled={viewYear === 2026 && viewMonth === 0}
                    aria-label="Mês anterior"
                    className="h-8 w-8 rounded-lg border border-slate-200 flex items-center justify-center text-slate-600 hover:bg-slate-50 disabled:opacity-30"
                  >
                    <ChevronLeft className="h-4 w-4" />
                  </button>
                  <h2 className="font-display text-base font-semibold text-slate-900 min-w-[148px] text-center">
                    {MONTH_NAMES_PT[viewMonth]} de {viewYear}
                  </h2>
                  <button
                    type="button"
                    onClick={nextMonth}
                    disabled={viewYear === 2027 && viewMonth === 11}
                    aria-label="Próximo mês"
                    className="h-8 w-8 rounded-lg border border-slate-200 flex items-center justify-center text-slate-600 hover:bg-slate-50 disabled:opacity-30"
                  >
                    <ChevronRight className="h-4 w-4" />
                  </button>
                </div>
                <div className="flex items-center gap-3">
                  {(viewYear !== 2026 || viewMonth !== 11) && (
                    <button
                      type="button"
                      onClick={() => {
                        setViewYear(2026);
                        setViewMonth(11);
                        setSelectedDay(null);
                      }}
                      className="text-xs font-medium text-slate-600 hover:text-slate-900 whitespace-nowrap"
                    >
                      Voltar para hoje
                    </button>
                  )}
                  {selectedDay && (
                    <button
                      type="button"
                      onClick={() => setSelectedDay(null)}
                      className="text-xs font-medium text-blue-700 hover:underline whitespace-nowrap"
                    >
                      Ver mês inteiro
                    </button>
                  )}
                </div>
              </div>

              <div className="grid grid-cols-7 gap-1 mb-2">
                {weekdays.map((w) => (
                  <div
                    key={w}
                    className="text-center text-[11px] font-medium text-slate-500 py-1"
                  >
                    {w}
                  </div>
                ))}
              </div>

              <div className="grid grid-cols-7 gap-1">
                {calendarCells.map((day, idx) => {
                  if (day === null) return <div key={`empty-${idx}`} className="h-14 sm:h-24" />;
                  const iso = `${viewYear}-${String(viewMonth + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
                  const dayHolidays = getHolidaysForDate(iso);
                  const dayEvents = getEventsForDate(iso);
                  const isToday = iso === '2026-12-22';
                  const isSelected = selectedDay === iso;
                  const hasClosedHoliday = dayHolidays.some((h) => h.operationMode === 'fechado');
                  const hasSpecialHoliday = dayHolidays.some((h) => h.operationMode === 'horario_especial');

                  const chips = [
                    ...dayHolidays.map((h) => ({
                      key: h.id,
                      label: h.title,
                      cls: getCalendarDayTone(h),
                      style: undefined as React.CSSProperties | undefined,
                    })),
                    ...dayEvents.map((e) => ({
                      key: e.id,
                      label: e.title,
                      cls: 'text-white',
                      style: { backgroundColor: portalConfig.accentColor } as React.CSSProperties,
                    })),
                  ];

                  return (
                    <button
                      key={iso}
                      type="button"
                      onClick={() => setSelectedDay(isSelected ? null : iso)}
                      className={`h-14 sm:h-24 p-1 sm:p-1.5 rounded-lg border text-left flex flex-col min-w-0 overflow-hidden transition-colors ${
                        isSelected
                          ? 'border-blue-600 bg-blue-50/50'
                          : isToday
                          ? 'border-slate-900 bg-slate-50'
                          : hasClosedHoliday
                          ? 'border-rose-200 bg-rose-50/35 hover:border-rose-300'
                          : hasSpecialHoliday
                          ? 'border-amber-200 bg-amber-50/35 hover:border-amber-300'
                          : 'border-slate-100 hover:border-slate-300 hover:bg-slate-50'
                      }`}
                    >
                      <span
                        className={`text-xs font-semibold tabular-nums ${
                          isToday
                            ? 'text-slate-900'
                            : hasClosedHoliday
                            ? 'text-rose-800'
                            : hasSpecialHoliday
                            ? 'text-amber-800'
                            : 'text-slate-700'
                        }`}
                      >
                        {day}
                      </span>
                      <div className="mt-1 space-y-0.5 overflow-hidden w-full">
                        {chips.slice(0, 2).map((chip) => (
                          <div
                            key={chip.key}
                            className={`text-[9px] sm:text-[10px] font-medium rounded px-1 py-0.5 truncate ${chip.cls}`}
                            style={chip.style}
                          >
                            {chip.label}
                          </div>
                        ))}
                        {chips.length > 2 && (
                          <p className="text-[9px] text-slate-500 font-medium px-0.5 tabular-nums">
                            +{chips.length - 2}
                          </p>
                        )}
                      </div>
                    </button>
                  );
                })}
              </div>

              {/* Clean Legend */}
              <div className="mt-4 pt-3 border-t border-slate-100 flex flex-wrap items-center gap-x-4 gap-y-1.5 text-[11px] text-slate-600">
                <span className="inline-flex items-center gap-1.5">
                  <span className="h-2.5 w-2.5 rounded-xs bg-rose-700 shrink-0" />
                  Feriado (loja fechada)
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <span className="h-2.5 w-2.5 rounded-xs bg-amber-600 shrink-0" />
                  Ponto facultativo / horário especial
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <span
                    className="h-2.5 w-2.5 rounded-xs shrink-0"
                    style={{ backgroundColor: portalConfig.accentColor }}
                  />
                  Evento interno
                </span>
              </div>
            </section>

            {/* Right Column: Holidays + Events List */}
            <section className="xl:col-span-5 bg-white border border-slate-200 rounded-xl overflow-hidden min-w-0">
              <div className="px-5 py-4 border-b border-slate-100 flex items-center justify-between gap-2">
                <h2 className="font-display text-base font-semibold text-slate-900">
                  {selectedDay
                    ? `Agenda de ${selectedDay.split('-').reverse().join('/')}`
                    : `${MONTH_NAMES_PT[viewMonth]} de ${viewYear}`}
                </h2>
                <span className="text-xs text-slate-500 tabular-nums whitespace-nowrap">
                  {displayedHolidays.length + displayedEvents.length} item(ns)
                </span>
              </div>

              {displayedHolidays.length === 0 && displayedEvents.length === 0 ? (
                <div className="p-8 text-center text-sm text-slate-500">
                  Nenhum feriado ou evento para os filtros selecionados.
                </div>
              ) : (
                <div className="divide-y divide-slate-100">
                  {/* Holidays & DP operation schedules */}
                  {displayedHolidays.map((h) => (
                    <button
                      key={h.id}
                      type="button"
                      onClick={() => setSelectedHoliday(h)}
                      className="w-full p-4 text-left hover:bg-slate-50 transition-colors"
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2 text-xs mb-1">
                        <span
                          className={`font-semibold ${
                            h.operationMode === 'fechado'
                              ? 'text-rose-700'
                              : h.operationMode === 'horario_especial'
                              ? 'text-amber-700'
                              : 'text-slate-600'
                          }`}
                        >
                          {SCOPE_SHORT_LABELS[h.scope]} · {formatOperationSummary(h)}
                        </span>
                        <span className="text-slate-500 tabular-nums">
                          {h.date.split('-').reverse().join('/')}
                        </span>
                      </div>
                      <p className="text-sm font-semibold text-slate-900">{h.title}</p>
                      <p className="text-xs text-slate-500 mt-1 flex items-center gap-1.5">
                        <Store className="h-3 w-3 shrink-0" />
                        <span className="truncate">{formatHolidayCoverage(h)}</span>
                      </p>
                      {h.dpNote && (
                        <p className="text-xs text-slate-600 mt-1.5 line-clamp-2 leading-relaxed">
                          {h.dpNote}
                        </p>
                      )}
                    </button>
                  ))}

                  {/* Corporate Events */}
                  {displayedEvents.map((evt) => (
                    <button
                      key={evt.id}
                      type="button"
                      onClick={() => setSelectedEvent(evt)}
                      className="w-full p-4 text-left hover:bg-slate-50 transition-colors"
                    >
                      <div className="flex items-center justify-between gap-2 text-xs text-slate-500 mb-1">
                        <span className="font-medium text-slate-700">{evt.category}</span>
                        <span className="tabular-nums">
                          {evt.date.split('-').reverse().join('/')} · {evt.startTime}
                        </span>
                      </div>
                      <p className="text-sm font-semibold text-slate-900">{evt.title}</p>
                      <p className="text-xs text-slate-500 mt-1 flex items-center gap-1.5">
                        <MapPin className="h-3 w-3 shrink-0" />
                        <span className="truncate">{evt.location}</span>
                      </p>
                      {evt.confirmedByMe && (
                        <p className="text-[11px] font-medium text-emerald-700 mt-1.5 inline-flex items-center gap-1">
                          <CheckCircle2 className="h-3 w-3" />
                          <span>Presença confirmada</span>
                        </p>
                      )}
                    </button>
                  ))}
                </div>
              )}
            </section>
          </div>
        </div>
      ) : (
        <div className="space-y-6">
          {/* Meeting Rooms */}
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-4">
            {MEETING_ROOMS.map((room) => (
              <div key={room.id} className="bg-white border border-slate-200 rounded-xl p-5 flex flex-col">
                <h3 className="font-display text-sm font-semibold text-slate-900">{room.name}</h3>
                <p className="text-xs text-slate-500 mt-0.5">{room.unit}</p>
                <p className="text-xs text-slate-700 mt-3 tabular-nums">
                  Capacidade: <strong>{room.capacity} pessoas</strong>
                </p>
                <p className="text-xs text-slate-500 mt-1.5 flex-1">
                  {room.resources.join(' · ')}
                </p>
                <button
                  type="button"
                  onClick={() => {
                    setRoomForm((prev) => ({ ...prev, roomId: room.id }));
                    setReserveModalOpen(true);
                  }}
                  className="mt-4 w-full py-2 rounded-lg border border-slate-200 text-xs font-semibold text-slate-800 hover:bg-slate-50"
                >
                  Solicitar reserva
                </button>
              </div>
            ))}
          </div>

          {/* Reservations table */}
          <section className="bg-white border border-slate-200 rounded-xl overflow-hidden">
            <div className="px-5 py-4 border-b border-slate-100">
              <h2 className="font-display text-base font-semibold text-slate-900">
                Reservas programadas
              </h2>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-slate-200 bg-slate-50 text-xs font-medium text-slate-500">
                    <th className="py-3 px-4">Reunião / Evento</th>
                    <th className="py-3 px-4">Sala</th>
                    <th className="py-3 px-4">Data e horário</th>
                    <th className="py-3 px-4">Responsável</th>
                    <th className="py-3 px-4">Situação</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 text-sm">
                  {reservations.map((res) => {
                    const room = MEETING_ROOMS.find((r) => r.id === res.roomId);
                    const req = getEmployeeById(res.requesterId);
                    return (
                      <tr key={res.id} className="hover:bg-slate-50">
                        <td className="py-3 px-4 font-medium text-slate-900">{res.title}</td>
                        <td className="py-3 px-4 text-slate-600">{room?.name}</td>
                        <td className="py-3 px-4 text-slate-600 tabular-nums whitespace-nowrap">
                          {res.date.split('-').reverse().join('/')} · {res.startTime}–{res.endTime}
                        </td>
                        <td className="py-3 px-4 text-slate-600">{req?.name}</td>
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
                            <p className="text-[11px] font-normal text-slate-500 mt-0.5">
                              Motivo: {res.rejectReason}
                            </p>
                          )}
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

      {/* Holiday Details Modal */}
      <Modal
        open={!!liveSelectedHoliday}
        onClose={() => setSelectedHoliday(null)}
        title={liveSelectedHoliday?.title || ''}
        subtitle={liveSelectedHoliday ? SCOPE_LABELS[liveSelectedHoliday.scope] : undefined}
        footer={
          <button
            type="button"
            onClick={() => setSelectedHoliday(null)}
            className="px-4 py-2 rounded-lg border border-slate-200 text-xs font-medium text-slate-700"
          >
            Fechar
          </button>
        }
      >
        {liveSelectedHoliday && (
          <div className="space-y-4 text-sm text-slate-700">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 bg-slate-50 p-4 rounded-xl text-xs">
              <div className="flex items-center gap-2">
                <CalendarIcon className="h-4 w-4 text-slate-400 shrink-0" />
                <span className="tabular-nums font-medium text-slate-900">
                  {liveSelectedHoliday.date.split('-').reverse().join('/')}
                </span>
              </div>
              <div className="flex items-center gap-2">
                <Clock className="h-4 w-4 text-slate-400 shrink-0" />
                <span
                  className={`font-semibold ${
                    liveSelectedHoliday.operationMode === 'fechado'
                      ? 'text-rose-700'
                      : liveSelectedHoliday.operationMode === 'horario_especial'
                      ? 'text-amber-700'
                      : 'text-slate-700'
                  }`}
                >
                  {formatOperationSummary(liveSelectedHoliday)}
                </span>
              </div>
              <div className="flex items-center gap-2 sm:col-span-2">
                <Store className="h-4 w-4 text-slate-400 shrink-0" />
                <span>Abrangência: {formatHolidayCoverage(liveSelectedHoliday)}</span>
              </div>
            </div>

            {liveSelectedHoliday.dpNote && (
              <div className="flex items-start gap-2.5 text-sm text-slate-700 leading-relaxed">
                <Info className="h-4 w-4 text-slate-400 shrink-0 mt-0.5" />
                <p>{liveSelectedHoliday.dpNote}</p>
              </div>
            )}

            <p className="text-xs text-slate-500 pt-2 border-t border-slate-100">
              Funcionamento definido pelo Departamento Pessoal do Grupo JRCA.
            </p>
          </div>
        )}
      </Modal>

      {/* Event Details Modal */}
      <Modal
        open={!!liveSelectedEvent}
        onClose={() => setSelectedEvent(null)}
        title={liveSelectedEvent?.title || ''}
        subtitle={liveSelectedEvent?.category}
        footer={
          liveSelectedEvent && (
            <>
              <button
                type="button"
                onClick={() => setSelectedEvent(null)}
                className="px-4 py-2 rounded-lg border border-slate-200 text-xs font-medium text-slate-700"
              >
                Fechar
              </button>
              <button
                type="button"
                onClick={() => toggleEventRsvp(liveSelectedEvent.id)}
                className={`px-4 py-2 rounded-lg text-xs font-semibold ${
                  liveSelectedEvent.confirmedByMe
                    ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                    : 'text-white'
                }`}
                style={
                  !liveSelectedEvent.confirmedByMe
                    ? { backgroundColor: portalConfig.accentColor }
                    : undefined
                }
              >
                {liveSelectedEvent.confirmedByMe ? 'Cancelar presença' : 'Confirmar presença'}
              </button>
            </>
          )
        }
      >
        {liveSelectedEvent && (
          <div className="space-y-4 text-sm text-slate-700">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 bg-slate-50 p-4 rounded-xl text-xs">
              <div className="flex items-center gap-2">
                <CalendarIcon className="h-4 w-4 text-slate-400" />
                <span className="tabular-nums">
                  {liveSelectedEvent.date.split('-').reverse().join('/')}
                </span>
              </div>
              <div className="flex items-center gap-2">
                <Clock className="h-4 w-4 text-slate-400" />
                <span className="tabular-nums">
                  {liveSelectedEvent.startTime} às {liveSelectedEvent.endTime}
                </span>
              </div>
              <div className="flex items-center gap-2">
                <MapPin className="h-4 w-4 text-slate-400" />
                <span>{liveSelectedEvent.location}</span>
              </div>
              <div className="flex items-center gap-2">
                <Users className="h-4 w-4 text-slate-400" />
                <span className="tabular-nums">
                  {liveSelectedEvent.attendeesCount} confirmados
                </span>
              </div>
            </div>
            <p className="leading-relaxed">{liveSelectedEvent.description}</p>
            <p className="text-xs text-slate-500">
              Organização: {liveSelectedEvent.organizer} · Público: {liveSelectedEvent.audienceLabel}
            </p>
          </div>
        )}
      </Modal>

      {/* Reserve Room Modal */}
      <Modal
        open={reserveModalOpen}
        onClose={() => setReserveModalOpen(false)}
        title="Reservar sala ou auditório"
        subtitle="A disponibilidade é verificada automaticamente na agenda."
      >
        <form onSubmit={handleBookRoom} className="space-y-4">
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">Sala ou espaço</label>
            <select
              value={roomForm.roomId}
              onChange={(e) => setRoomForm({ ...roomForm, roomId: e.target.value })}
              className="w-full h-9 px-3 rounded-lg border border-slate-300 text-sm bg-white"
            >
              {MEETING_ROOMS.map((r) => (
                <option key={r.id} value={r.id}>
                  {r.name} ({r.unit} — {r.capacity} lugares)
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">Título da reunião</label>
            <input
              type="text"
              required
              value={roomForm.title}
              onChange={(e) => setRoomForm({ ...roomForm, title: e.target.value })}
              placeholder="Ex.: Alinhamento mensal de operações"
              className="w-full h-9 px-3 rounded-lg border border-slate-300 text-sm"
            />
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Data</label>
              <input
                type="date"
                value={roomForm.date}
                onChange={(e) => setRoomForm({ ...roomForm, date: e.target.value })}
                className="w-full h-9 px-2.5 rounded-lg border border-slate-300 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Início</label>
              <input
                type="time"
                value={roomForm.startTime}
                onChange={(e) => setRoomForm({ ...roomForm, startTime: e.target.value })}
                className="w-full h-9 px-2.5 rounded-lg border border-slate-300 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Término</label>
              <input
                type="time"
                value={roomForm.endTime}
                onChange={(e) => setRoomForm({ ...roomForm, endTime: e.target.value })}
                className="w-full h-9 px-2.5 rounded-lg border border-slate-300 text-sm"
              />
            </div>
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => setReserveModalOpen(false)}
              className="px-4 py-2 rounded-lg border border-slate-200 text-xs font-medium text-slate-700"
            >
              Cancelar
            </button>
            <button
              type="submit"
              className="px-4 py-2 rounded-lg text-xs font-semibold text-white"
              style={{ backgroundColor: portalConfig.accentColor }}
            >
              Confirmar reserva
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
};
