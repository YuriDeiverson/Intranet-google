import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Calendar as CalendarIcon,
  CalendarPlus,
  Check,
  CheckCircle2,
  ChevronDown,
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
import { CorporateEvent, HolidayItem, RoomReservation } from '../../types/intranet';
import {
  HOLIDAY_STATES,
  MONTH_NAMES_PT,
  SCOPE_LABELS,
  SCOPE_SHORT_LABELS,
  formatHolidayCoverage,
  formatOperationSummary,
  holidayAppliesToState,
  holidayAppliesToUnit,
} from '../../utils/holidays';
import { getIsoWeekNumber, parseIsoDate, toIsoDate } from '../shared/PeriodFilter';
import { SingleDatePicker } from '../shared/SingleDatePicker';
import { Modal } from '../shared/Modal';

const WEEKDAYS_MON = ['Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb', 'Dom'];
const MONTHS_SHORT = ['jan', 'fev', 'mar', 'abr', 'mai', 'jun', 'jul', 'ago', 'set', 'out', 'nov', 'dez'];

function pad2(n: number): string {
  return String(n).padStart(2, '0');
}

function addDays(date: Date, days: number): Date {
  return new Date(date.getFullYear(), date.getMonth(), date.getDate() + days);
}

function startOfIsoWeek(date: Date): Date {
  const day = date.getDay();
  const diff = day === 0 ? -6 : 1 - day;
  return new Date(date.getFullYear(), date.getMonth(), date.getDate() + diff);
}

function formatBrShort(iso: string): string {
  const d = parseIsoDate(iso);
  return `${pad2(d.getDate())} ${MONTHS_SHORT[d.getMonth()]}`;
}

function formatBrFull(iso: string): string {
  const [y, m, d] = iso.slice(0, 10).split('-');
  return `${d}/${m}/${y}`;
}

function isOptionalHoliday(h: HolidayItem): boolean {
  return h.scope === 'facultativo' || h.operationMode === 'horario_especial';
}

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

  const todayDate = useMemo(() => {
    const n = new Date();
    return new Date(n.getFullYear(), n.getMonth(), n.getDate());
  }, []);
  const todayIso = useMemo(() => toIsoDate(todayDate), [todayDate]);

  const [tab, setTab] = useState<'calendario' | 'salas'>('calendario');
  const [calView, setCalView] = useState<'month' | 'week'>('month');
  const [viewYear, setViewYear] = useState(todayDate.getFullYear());
  const [viewMonth, setViewMonth] = useState(todayDate.getMonth()); // 0-indexed
  const [weekAnchorIso, setWeekAnchorIso] = useState(todayIso);
  const [selectedDay, setSelectedDay] = useState<string | null>(null);
  const [monthPickerOpen, setMonthPickerOpen] = useState(false);
  const monthPickerRef = useRef<HTMLDivElement>(null);

  // Unified scope filter (no duplicate buttons)
  const [scopeFilter, setScopeFilter] = useState<string>('todas'); // 'todas' | 'minha_unidade' | 'UF:AL' | unit name
  const [showFixedHolidays, setShowFixedHolidays] = useState(true);
  const [showOptionalHolidays, setShowOptionalHolidays] = useState(true);
  const [showEvents, setShowEvents] = useState(true);
  const [showReservations, setShowReservations] = useState(false);

  const [selectedEvent, setSelectedEvent] = useState<CorporateEvent | null>(null);
  const [selectedHoliday, setSelectedHoliday] = useState<HolidayItem | null>(null);
  const [reserveModalOpen, setReserveModalOpen] = useState(false);

  const [roomForm, setRoomForm] = useState({
    roomId: MEETING_ROOMS[0].id,
    date: toIsoDate(addDays(todayDate, 1)),
    startTime: '10:00',
    endTime: '11:30',
    title: '',
  });

  useEffect(() => {
    if (!agendaFocusEventId) return;
    const target = events.find((e) => e.id === agendaFocusEventId);
    if (target) {
      setTab('calendario');
      const d = parseIsoDate(target.date);
      setViewYear(d.getFullYear());
      setViewMonth(d.getMonth());
      setWeekAnchorIso(target.date);
      setSelectedDay(target.date);
      setSelectedEvent(target);
    }
    setAgendaFocusEventId(null);
  }, [agendaFocusEventId, events, setAgendaFocusEventId]);

  useEffect(() => {
    if (!monthPickerOpen) return;
    const onDown = (e: MouseEvent) => {
      if (monthPickerRef.current && !monthPickerRef.current.contains(e.target as Node)) {
        setMonthPickerOpen(false);
      }
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setMonthPickerOpen(false);
    };
    document.addEventListener('mousedown', onDown);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('mousedown', onDown);
      document.removeEventListener('keydown', onKey);
    };
  }, [monthPickerOpen]);

  const currentMonthPrefix = `${viewYear}-${pad2(viewMonth + 1)}`;

  // Build continuous Mon–Sun month weeks including soft overflow days
  const monthWeeks = useMemo(() => {
    const first = new Date(viewYear, viewMonth, 1);
    const last = new Date(viewYear, viewMonth + 1, 0);
    let cursor = startOfIsoWeek(first);
    const rows: Array<{
      weekNum: number;
      startIso: string;
      days: Array<{ iso: string; day: number; inMonth: boolean; isWeekend: boolean }>;
    }> = [];

    while (cursor <= last || rows.length === 0) {
      const weekNum = getIsoWeekNumber(cursor);
      const startIso = toIsoDate(cursor);
      const days = Array.from({ length: 7 }, (_, i) => {
        const d = addDays(cursor, i);
        return {
          iso: toIsoDate(d),
          day: d.getDate(),
          inMonth: d.getMonth() === viewMonth && d.getFullYear() === viewYear,
          isWeekend: i >= 5,
        };
      });
      rows.push({ weekNum, startIso, days });
      cursor = addDays(cursor, 7);
    }
    return rows;
  }, [viewYear, viewMonth]);

  // Build active 7-day week for week view
  const activeWeek = useMemo(() => {
    const start = startOfIsoWeek(parseIsoDate(weekAnchorIso));
    const weekNum = getIsoWeekNumber(start);
    const days = Array.from({ length: 7 }, (_, i) => {
      const d = addDays(start, i);
      return {
        iso: toIsoDate(d),
        day: d.getDate(),
        monthIdx: d.getMonth(),
        year: d.getFullYear(),
        weekday: WEEKDAYS_MON[i],
        isWeekend: i >= 5,
      };
    });
    return { weekNum, startIso: days[0].iso, endIso: days[6].iso, days };
  }, [weekAnchorIso]);

  const navigatePrev = () => {
    setSelectedDay(null);
    if (calView === 'week') {
      const prev = addDays(parseIsoDate(weekAnchorIso), -7);
      setWeekAnchorIso(toIsoDate(prev));
      setViewYear(prev.getFullYear());
      setViewMonth(prev.getMonth());
    } else {
      const prev = new Date(viewYear, viewMonth - 1, 1);
      setViewYear(prev.getFullYear());
      setViewMonth(prev.getMonth());
      setWeekAnchorIso(toIsoDate(prev));
    }
  };

  const navigateNext = () => {
    setSelectedDay(null);
    if (calView === 'week') {
      const next = addDays(parseIsoDate(weekAnchorIso), 7);
      setWeekAnchorIso(toIsoDate(next));
      setViewYear(next.getFullYear());
      setViewMonth(next.getMonth());
    } else {
      const next = new Date(viewYear, viewMonth + 1, 1);
      setViewYear(next.getFullYear());
      setViewMonth(next.getMonth());
      setWeekAnchorIso(toIsoDate(next));
    }
  };

  const jumpToToday = () => {
    setViewYear(todayDate.getFullYear());
    setViewMonth(todayDate.getMonth());
    setWeekAnchorIso(todayIso);
    setSelectedDay(null);
  };

  const isViewingToday =
    calView === 'month'
      ? viewYear === todayDate.getFullYear() && viewMonth === todayDate.getMonth()
      : activeWeek.startIso <= todayIso && activeWeek.endIso >= todayIso;

  // Scope + Layer filtering
  const scopedHolidays = useMemo(() => {
    return holidays.filter((h) => {
      if (scopeFilter === 'todas') return true;
      if (scopeFilter === 'minha_unidade') return holidayAppliesToUnit(h, currentUser.unit);
      if (scopeFilter.startsWith('UF:')) {
        return holidayAppliesToState(h, scopeFilter.replace('UF:', ''));
      }
      return holidayAppliesToUnit(h, scopeFilter);
    });
  }, [holidays, scopeFilter, currentUser.unit]);

  const filteredHolidays = useMemo(() => {
    return scopedHolidays.filter((h) =>
      isOptionalHoliday(h) ? showOptionalHolidays : showFixedHolidays
    );
  }, [scopedHolidays, showFixedHolidays, showOptionalHolidays]);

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

  const filteredReservations = useMemo(() => {
    return reservations.filter((r) => {
      if (r.status === 'recusada') return false;
      if (scopeFilter === 'todas') return true;
      const room = MEETING_ROOMS.find((rm) => rm.id === r.roomId);
      if (!room) return true;
      if (scopeFilter === 'minha_unidade') return room.unit === currentUser.unit;
      if (scopeFilter.startsWith('UF:')) return room.unit.includes(`(${scopeFilter.replace('UF:', '')})`);
      return room.unit === scopeFilter;
    });
  }, [reservations, scopeFilter, currentUser.unit]);

  const getHolidaysForDate = (iso: string) => filteredHolidays.filter((h) => h.date === iso);
  const getEventsForDate = (iso: string) =>
    filteredEvents.filter((e) => e.date === iso).sort((a, b) => a.startTime.localeCompare(b.startTime));
  const getReservationsForDate = (iso: string) =>
    showReservations
      ? filteredReservations.filter((r) => r.date === iso).sort((a, b) => a.startTime.localeCompare(b.startTime))
      : [];

  // Counts for layer toggle chips in current view range
  const inActiveRange = (iso: string) => {
    if (calView === 'week') return iso >= activeWeek.startIso && iso <= activeWeek.endIso;
    return iso.startsWith(currentMonthPrefix);
  };

  const fixedCount = scopedHolidays.filter((h) => !isOptionalHoliday(h) && inActiveRange(h.date)).length;
  const optionalCount = scopedHolidays.filter((h) => isOptionalHoliday(h) && inActiveRange(h.date)).length;
  const eventsCount = events.filter((e) => inActiveRange(e.date)).length;
  const reservationsCount = filteredReservations.filter((r) => inActiveRange(r.date)).length;

  // Side panel items
  const sideMatches = (iso: string) => {
    if (selectedDay) return iso === selectedDay;
    return inActiveRange(iso);
  };

  const displayedHolidays = filteredHolidays
    .filter((h) => sideMatches(h.date))
    .sort((a, b) => a.date.localeCompare(b.date));

  const displayedEvents = filteredEvents
    .filter((e) => sideMatches(e.date))
    .sort((a, b) => `${a.date} ${a.startTime}`.localeCompare(`${b.date} ${b.startTime}`));

  const displayedReservations: RoomReservation[] = (showReservations || !!selectedDay)
    ? filteredReservations
        .filter((r) => sideMatches(r.date))
        .sort((a, b) => `${a.date} ${a.startTime}`.localeCompare(`${b.date} ${b.startTime}`))
    : [];

  const totalDisplayed = displayedHolidays.length + displayedEvents.length + displayedReservations.length;

  const sideTitle = useMemo(() => {
    if (selectedDay) {
      const d = parseIsoDate(selectedDay);
      return `${d.getDate()} de ${MONTH_NAMES_PT[d.getMonth()].toLowerCase()}`;
    }
    if (calView === 'week') {
      return `Semana ${pad2(activeWeek.weekNum)}`;
    }
    return `${MONTH_NAMES_PT[viewMonth]} de ${viewYear}`;
  }, [selectedDay, calView, activeWeek.weekNum, viewMonth, viewYear]);

  const sideSubtitle = useMemo(() => {
    if (selectedDay) {
      const d = parseIsoDate(selectedDay);
      const dayLabel = ['Domingo', 'Segunda-feira', 'Terça-feira', 'Quarta-feira', 'Quinta-feira', 'Sexta-feira', 'Sábado'][d.getDay()];
      return `${dayLabel} · ${d.getFullYear()}`;
    }
    if (calView === 'week') {
      return `${formatBrShort(activeWeek.startIso)} – ${formatBrShort(activeWeek.endIso)}`;
    }
    return `${totalDisplayed} ${totalDisplayed === 1 ? 'registro' : 'registros'}`;
  }, [selectedDay, calView, activeWeek, totalDisplayed]);

  const openReserveForDate = (isoDate?: string, roomId?: string) => {
    setRoomForm((prev) => ({
      ...prev,
      date: isoDate || selectedDay || prev.date || todayIso,
      roomId: roomId || prev.roomId,
    }));
    setReserveModalOpen(true);
  };

  const liveSelectedEvent = selectedEvent
    ? events.find((e) => e.id === selectedEvent.id) || null
    : null;

  const liveSelectedHoliday = selectedHoliday
    ? holidays.find((h) => h.id === selectedHoliday.id) || null
    : null;

  // Reservations already occupying the selected room + date inside the modal
  const modalRoomBookings = useMemo(() => {
    return reservations
      .filter((r) => r.roomId === roomForm.roomId && r.date === roomForm.date && r.status !== 'recusada')
      .sort((a, b) => a.startTime.localeCompare(b.startTime));
  }, [reservations, roomForm.roomId, roomForm.date]);

  const handleBookRoom = (e: React.FormEvent) => {
    e.preventDefault();
    if (!roomForm.title.trim()) return;
    const ok = addReservation(roomForm);
    if (!ok) return;
    setRoomForm((prev) => ({ ...prev, title: '' }));
    setReserveModalOpen(false);
  };

  const handleSelectDay = (iso: string, inMonth: boolean) => {
    if (!inMonth) {
      const d = parseIsoDate(iso);
      setViewYear(d.getFullYear());
      setViewMonth(d.getMonth());
    }
    setWeekAnchorIso(iso);
    setSelectedDay((prev) => (prev === iso ? null : iso));
  };

  const renderDateBlock = (iso: string, tone: 'rose' | 'amber' | 'blue' | 'emerald') => {
    const d = parseIsoDate(iso);
    const toneMap = {
      rose: 'bg-rose-50 text-rose-700 border-rose-100',
      amber: 'bg-amber-50 text-amber-700 border-amber-100',
      blue: 'bg-blue-50 text-blue-700 border-blue-100',
      emerald: 'bg-emerald-50 text-emerald-700 border-emerald-100',
    };
    return (
      <div
        className={`w-11 h-12 rounded-lg border flex flex-col items-center justify-center shrink-0 tabular-nums ${toneMap[tone]}`}
      >
        <span className="text-sm font-bold leading-none">{pad2(d.getDate())}</span>
        <span className="text-[10px] font-medium uppercase mt-0.5 leading-none opacity-80">
          {MONTHS_SHORT[d.getMonth()]}
        </span>
      </div>
    );
  };

  return (
    <div className="space-y-5">
      {/* Top Row: View tabs + Primary action */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-center gap-1 p-1 bg-slate-200/70 rounded-lg self-start">
          <button
            type="button"
            onClick={() => setTab('calendario')}
            className={`px-3.5 py-1.5 rounded-md text-xs font-semibold whitespace-nowrap transition-colors ${
              tab === 'calendario' ? 'bg-white text-slate-900 shadow-2xs' : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            Calendário
          </button>
          <button
            type="button"
            onClick={() => setTab('salas')}
            className={`px-3.5 py-1.5 rounded-md text-xs font-semibold whitespace-nowrap transition-colors ${
              tab === 'salas' ? 'bg-white text-slate-900 shadow-2xs' : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            Reserva de salas
            <span className="ml-1.5 text-[11px] font-normal text-slate-400 tabular-nums">
              {reservations.filter((r) => r.status !== 'recusada').length}
            </span>
          </button>
        </div>

        <button
          type="button"
          onClick={() => openReserveForDate()}
          className="inline-flex items-center justify-center gap-1.5 h-9 px-4 rounded-lg text-xs font-semibold text-white shadow-2xs hover:opacity-95 transition-opacity whitespace-nowrap shrink-0 self-start sm:self-auto"
          style={{ backgroundColor: portalConfig.accentColor }}
        >
          <Plus className="h-3.5 w-3.5" />
          <span>Reservar sala</span>
        </button>
      </div>

      {tab === 'calendario' ? (
        <div className="space-y-4">
          {/* Unified Filter & Layer Bar (legend integrated into toggles) */}
          <div className="bg-white border border-slate-200 rounded-xl px-3.5 py-3 flex flex-col xl:flex-row xl:items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-2 min-w-0">
              <select
                aria-label="Filtrar calendário por abrangência"
                value={scopeFilter}
                onChange={(e) => setScopeFilter(e.target.value)}
                className="h-8 px-2.5 rounded-lg border border-slate-200 bg-white text-xs font-medium text-slate-700 hover:border-slate-300 focus:outline-none focus:border-blue-600 max-w-full sm:max-w-[270px]"
              >
                <option value="todas">Todas as unidades do Grupo JRCA</option>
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

              <div className="inline-flex items-center gap-0.5 p-0.5 bg-slate-100 rounded-lg">
                <button
                  type="button"
                  onClick={() => setCalView('month')}
                  className={`px-2.5 py-1 rounded-md text-xs font-medium whitespace-nowrap transition-colors ${
                    calView === 'month' ? 'bg-white text-slate-900 shadow-2xs' : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  Mês
                </button>
                <button
                  type="button"
                  onClick={() => {
                    if (selectedDay) setWeekAnchorIso(selectedDay);
                    setCalView('week');
                  }}
                  className={`px-2.5 py-1 rounded-md text-xs font-medium whitespace-nowrap transition-colors ${
                    calView === 'week' ? 'bg-white text-slate-900 shadow-2xs' : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  Semana
                </button>
              </div>
            </div>

            {/* Interactive Layer Toggles (doubling as the calendar legend) */}
            <div className="flex flex-wrap items-center gap-1.5">
              {(
                [
                  {
                    active: showFixedHolidays,
                    toggle: () => setShowFixedHolidays((v) => !v),
                    label: 'Feriados',
                    count: fixedCount,
                    dot: 'bg-rose-600',
                    activeCls: 'border-rose-200 bg-rose-50/80 text-rose-900',
                  },
                  {
                    active: showOptionalHolidays,
                    toggle: () => setShowOptionalHolidays((v) => !v),
                    label: 'Facultativos',
                    count: optionalCount,
                    dot: 'bg-amber-500',
                    activeCls: 'border-amber-200 bg-amber-50/80 text-amber-900',
                  },
                  {
                    active: showEvents,
                    toggle: () => setShowEvents((v) => !v),
                    label: 'Eventos',
                    count: eventsCount,
                    dot: 'bg-blue-700',
                    activeCls: 'border-blue-200 bg-blue-50/80 text-blue-900',
                  },
                  {
                    active: showReservations,
                    toggle: () => setShowReservations((v) => !v),
                    label: 'Salas',
                    count: reservationsCount,
                    dot: 'bg-emerald-600',
                    activeCls: 'border-emerald-200 bg-emerald-50/80 text-emerald-900',
                  },
                ] as const
              ).map((layer) => (
                <button
                  key={layer.label}
                  type="button"
                  onClick={layer.toggle}
                  aria-pressed={layer.active}
                  className={`h-7 px-2.5 rounded-lg border text-[11px] font-medium inline-flex items-center gap-1.5 whitespace-nowrap transition-colors ${
                    layer.active
                      ? layer.activeCls
                      : 'border-slate-200 bg-white text-slate-400 hover:text-slate-600 hover:border-slate-300'
                  }`}
                >
                  <span
                    className={`h-2 w-2 rounded-xs shrink-0 transition-opacity ${layer.dot} ${
                      layer.active ? 'opacity-100' : 'opacity-30'
                    }`}
                  />
                  <span>{layer.label}</span>
                  <span className="tabular-nums opacity-70">{layer.count}</span>
                </button>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-1 xl:grid-cols-12 gap-5 items-start">
            {/* Main Calendar Card */}
            <section className="xl:col-span-8 bg-white border border-slate-200 rounded-xl overflow-hidden min-w-0">
              {/* Calendar Navigation Header */}
              <div className="px-4 py-3 border-b border-slate-200 flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={navigatePrev}
                    aria-label={calView === 'week' ? 'Semana anterior' : 'Mês anterior'}
                    className="h-8 w-8 rounded-lg border border-slate-200 flex items-center justify-center text-slate-600 hover:bg-slate-50 hover:text-slate-900 transition-colors"
                  >
                    <ChevronLeft className="h-4 w-4" />
                  </button>

                  {/* Clickable Month / Year Quick Jump */}
                  <div className="relative" ref={monthPickerRef}>
                    <button
                      type="button"
                      onClick={() => setMonthPickerOpen((o) => !o)}
                      aria-expanded={monthPickerOpen}
                      className="h-8 px-3 rounded-lg hover:bg-slate-100 inline-flex items-center gap-1.5 text-sm font-display font-bold text-slate-900 transition-colors whitespace-nowrap"
                    >
                      <span>
                        {calView === 'week'
                          ? `Semana ${pad2(activeWeek.weekNum)} · ${formatBrShort(activeWeek.startIso)} – ${formatBrShort(activeWeek.endIso)}`
                          : `${MONTH_NAMES_PT[viewMonth]} de ${viewYear}`}
                      </span>
                      <ChevronDown className={`h-3.5 w-3.5 text-slate-400 transition-transform ${monthPickerOpen ? 'rotate-180' : ''}`} />
                    </button>

                    {monthPickerOpen && (
                      <div className="absolute left-0 top-10 z-30 w-[264px] bg-white border border-slate-200 rounded-xl shadow-[0_18px_40px_-14px_rgba(15,23,42,0.24)] p-3 animate-popover-in">
                        <div className="flex items-center justify-between mb-2.5">
                          <button
                            type="button"
                            onClick={() => setViewYear((y) => y - 1)}
                            aria-label="Ano anterior"
                            className="h-7 w-7 rounded-md border border-slate-200 flex items-center justify-center text-slate-600 hover:bg-slate-50"
                          >
                            <ChevronLeft className="h-3.5 w-3.5" />
                          </button>
                          <span className="text-xs font-bold text-slate-900 tabular-nums">{viewYear}</span>
                          <button
                            type="button"
                            onClick={() => setViewYear((y) => y + 1)}
                            aria-label="Próximo ano"
                            className="h-7 w-7 rounded-md border border-slate-200 flex items-center justify-center text-slate-600 hover:bg-slate-50"
                          >
                            <ChevronRight className="h-3.5 w-3.5" />
                          </button>
                        </div>
                        <div className="grid grid-cols-3 gap-1.5">
                          {MONTH_NAMES_PT.map((mName, idx) => {
                            const active = idx === viewMonth;
                            const isCurrent =
                              viewYear === todayDate.getFullYear() && idx === todayDate.getMonth();
                            return (
                              <button
                                key={mName}
                                type="button"
                                onClick={() => {
                                  setViewMonth(idx);
                                  setWeekAnchorIso(toIsoDate(new Date(viewYear, idx, 1)));
                                  setSelectedDay(null);
                                  setMonthPickerOpen(false);
                                }}
                                className={`h-9 rounded-lg text-xs font-medium transition-colors ${
                                  active
                                    ? 'bg-blue-700 text-white font-semibold'
                                    : isCurrent
                                    ? 'bg-blue-50 text-blue-800 hover:bg-blue-100'
                                    : 'text-slate-700 hover:bg-slate-100'
                                }`}
                              >
                                {mName.slice(0, 3)}
                              </button>
                            );
                          })}
                        </div>
                      </div>
                    )}
                  </div>

                  <button
                    type="button"
                    onClick={navigateNext}
                    aria-label={calView === 'week' ? 'Próxima semana' : 'Próximo mês'}
                    className="h-8 w-8 rounded-lg border border-slate-200 flex items-center justify-center text-slate-600 hover:bg-slate-50 hover:text-slate-900 transition-colors"
                  >
                    <ChevronRight className="h-4 w-4" />
                  </button>
                </div>

                <div className="flex items-center gap-2">
                  {!isViewingToday && (
                    <button
                      type="button"
                      onClick={jumpToToday}
                      className="h-8 px-2.5 rounded-lg border border-slate-200 bg-white text-xs font-medium text-slate-700 hover:bg-slate-50 whitespace-nowrap transition-colors"
                    >
                      Hoje
                    </button>
                  )}
                  {selectedDay && (
                    <button
                      type="button"
                      onClick={() => setSelectedDay(null)}
                      className="h-8 px-2.5 rounded-lg text-xs font-semibold text-blue-700 hover:bg-blue-50 whitespace-nowrap transition-colors"
                    >
                      {calView === 'week' ? 'Ver semana inteira' : 'Ver mês inteiro'}
                    </button>
                  )}
                </div>
              </div>

              {calView === 'month' ? (
                <div>
                  {/* Weekday Header Row */}
                  <div className="grid grid-cols-7 sm:grid-cols-[38px_repeat(7,1fr)] bg-slate-50/80 border-b border-slate-200">
                    <span
                      className="hidden sm:flex items-center justify-center text-[10px] font-medium text-slate-400 border-r border-slate-100"
                      title="Número da semana (clique para abrir a visão semanal)"
                    >
                      Sem
                    </span>
                    {WEEKDAYS_MON.map((w, idx) => (
                      <div
                        key={w}
                        className={`text-center text-[11px] font-semibold py-2 ${
                          idx >= 5 ? 'text-slate-400' : 'text-slate-600'
                        }`}
                      >
                        {w}
                      </div>
                    ))}
                  </div>

                  {/* Continuous Hairline Monthly Grid */}
                  <div className="divide-y divide-slate-100">
                    {monthWeeks.map((week) => (
                      <div
                        key={week.startIso}
                        className="grid grid-cols-7 sm:grid-cols-[38px_repeat(7,1fr)]"
                      >
                        {/* Clickable ISO Week Gutter */}
                        <button
                          type="button"
                          onClick={() => {
                            setWeekAnchorIso(week.startIso);
                            setSelectedDay(null);
                            setCalView('week');
                          }}
                          title={`Abrir semana ${pad2(week.weekNum)}`}
                          className="hidden sm:flex items-start justify-center pt-2.5 text-[10px] font-mono tabular-nums text-slate-400 bg-slate-50/50 hover:bg-blue-50 hover:text-blue-700 border-r border-slate-100 transition-colors"
                        >
                          S{pad2(week.weekNum)}
                        </button>

                        {week.days.map((cell, dayIdx) => {
                          const dayHolidays = getHolidaysForDate(cell.iso);
                          const dayEvents = getEventsForDate(cell.iso);
                          const dayRes = getReservationsForDate(cell.iso);
                          const isToday = cell.iso === todayIso;
                          const isSelected = selectedDay === cell.iso;
                          const hasClosed = dayHolidays.some((h) => !isOptionalHoliday(h) && h.operationMode === 'fechado');
                          const hasOptional = dayHolidays.some((h) => isOptionalHoliday(h));

                          const items: Array<{
                            key: string;
                            label: string;
                            dotCls: string;
                            barCls: string;
                            barStyle?: React.CSSProperties;
                          }> = [
                            ...dayHolidays.map((h) => {
                              const optional = isOptionalHoliday(h);
                              return {
                                key: h.id,
                                label: h.title,
                                dotCls: optional ? 'bg-amber-500' : 'bg-rose-600',
                                barCls: optional
                                  ? 'bg-amber-100 text-amber-900'
                                  : 'bg-rose-100 text-rose-900',
                              };
                            }),
                            ...dayEvents.map((e) => ({
                              key: e.id,
                              label: `${e.startTime} ${e.title}`,
                              dotCls: 'bg-blue-700',
                              barCls: 'text-white',
                              barStyle: { backgroundColor: portalConfig.accentColor },
                            })),
                            ...dayRes.map((r) => ({
                              key: r.id,
                              label: `${r.startTime} ${r.title}`,
                              dotCls: 'bg-emerald-600',
                              barCls: 'bg-emerald-50 text-emerald-900',
                            })),
                          ];

                          const cellBg = isSelected
                            ? 'bg-blue-50/70 ring-1 ring-inset ring-blue-500 z-10'
                            : !cell.inMonth
                            ? 'bg-slate-50/45 hover:bg-slate-100/70'
                            : hasClosed
                            ? 'bg-rose-50/35 hover:bg-rose-50/60'
                            : hasOptional
                            ? 'bg-amber-50/30 hover:bg-amber-50/55'
                            : cell.isWeekend
                            ? 'bg-slate-50/65 hover:bg-slate-100/70'
                            : 'bg-white hover:bg-slate-50/90';

                          return (
                            <button
                              key={cell.iso}
                              type="button"
                              onClick={() => handleSelectDay(cell.iso, cell.inMonth)}
                              aria-label={`${formatBrFull(cell.iso)}${items.length ? `, ${items.length} item(ns)` : ''}`}
                              aria-pressed={isSelected}
                              className={`relative min-h-[58px] sm:min-h-[104px] p-1.5 text-left flex flex-col min-w-0 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-blue-600 ${
                                dayIdx < 6 ? 'border-r border-slate-100' : ''
                              } ${cellBg}`}
                            >
                              <div className="flex items-center justify-between w-full mb-1">
                                <span
                                  className={`inline-flex items-center justify-center text-xs tabular-nums transition-colors ${
                                    isToday
                                      ? 'w-6 h-6 rounded-full bg-slate-900 text-white font-semibold'
                                      : isSelected
                                      ? 'font-bold text-blue-800 pl-0.5'
                                      : !cell.inMonth
                                      ? 'text-slate-300 font-normal pl-0.5'
                                      : hasClosed
                                      ? 'text-rose-700 font-semibold pl-0.5'
                                      : hasOptional
                                      ? 'text-amber-700 font-semibold pl-0.5'
                                      : cell.isWeekend
                                      ? 'text-slate-400 font-medium pl-0.5'
                                      : 'text-slate-700 font-medium pl-0.5'
                                  }`}
                                >
                                  {cell.day}
                                </span>
                                {items.length > 0 && (
                                  <span className="hidden sm:inline text-[10px] text-slate-400 tabular-nums pr-0.5">
                                    {items.length > 2 ? `${items.length}` : ''}
                                  </span>
                                )}
                              </div>

                              {/* Mobile: crisp compact indicator dots (no unreadable truncated text) */}
                              {items.length > 0 && (
                                <div className="flex sm:hidden flex-wrap items-center gap-1 mt-auto pt-1 px-0.5">
                                  {items.slice(0, 4).map((item) => (
                                    <span
                                      key={item.key}
                                      className={`h-1.5 w-1.5 rounded-full ${item.dotCls}`}
                                    />
                                  ))}
                                  {items.length > 4 && (
                                    <span className="text-[9px] text-slate-400 font-medium leading-none">
                                      +
                                    </span>
                                  )}
                                </div>
                              )}

                              {/* Desktop: clean readable bars with time & title */}
                              <div className="hidden sm:flex flex-col gap-1 w-full overflow-hidden mt-0.5">
                                {items.slice(0, 2).map((item) => (
                                  <span
                                    key={item.key}
                                    className={`text-[10px] font-medium rounded px-1.5 py-0.5 truncate leading-tight ${item.barCls}`}
                                    style={item.barStyle}
                                  >
                                    {item.label}
                                  </span>
                                ))}
                                {items.length > 2 && (
                                  <span className="text-[10px] font-medium text-slate-500 px-1 tabular-nums">
                                    +{items.length - 2} mais
                                  </span>
                                )}
                              </div>
                            </button>
                          );
                        })}
                      </div>
                    ))}
                  </div>
                </div>
              ) : (
                /* Week View (7-day horizontal agenda on desktop, stacked on mobile) */
                <div className="divide-y md:divide-y-0 md:divide-x divide-slate-100 grid grid-cols-1 md:grid-cols-7">
                  {activeWeek.days.map((wd) => {
                    const dayHolidays = getHolidaysForDate(wd.iso);
                    const dayEvents = getEventsForDate(wd.iso);
                    const dayRes = getReservationsForDate(wd.iso);
                    const isToday = wd.iso === todayIso;
                    const isSelected = selectedDay === wd.iso;

                    return (
                      <div
                        key={wd.iso}
                        className={`flex flex-col md:min-h-[360px] p-3 transition-colors ${
                          isSelected
                            ? 'bg-blue-50/45'
                            : wd.isWeekend
                            ? 'bg-slate-50/60'
                            : 'bg-white'
                        }`}
                      >
                        <button
                          type="button"
                          onClick={() => setSelectedDay(isSelected ? null : wd.iso)}
                          className="flex md:flex-col items-center justify-between md:justify-center gap-1 pb-2.5 mb-2.5 border-b border-slate-100 w-full text-left md:text-center"
                        >
                          <span className={`text-[11px] font-semibold ${wd.isWeekend ? 'text-slate-400' : 'text-slate-500'}`}>
                            {wd.weekday}
                          </span>
                          <span
                            className={`inline-flex items-center justify-center text-sm font-bold tabular-nums w-8 h-8 rounded-full ${
                              isToday
                                ? 'bg-slate-900 text-white'
                                : isSelected
                                ? 'bg-blue-700 text-white'
                                : 'text-slate-800 hover:bg-slate-100'
                            }`}
                          >
                            {pad2(wd.day)}
                          </span>
                        </button>

                        <div className="space-y-1.5 flex-1">
                          {dayHolidays.map((h) => {
                            const optional = isOptionalHoliday(h);
                            return (
                              <button
                                key={h.id}
                                type="button"
                                onClick={() => setSelectedHoliday(h)}
                                className={`w-full text-left p-2 rounded-lg text-[11px] transition-colors ${
                                  optional
                                    ? 'bg-amber-50 hover:bg-amber-100 text-amber-900 border border-amber-200/70'
                                    : 'bg-rose-50 hover:bg-rose-100 text-rose-900 border border-rose-200/70'
                                }`}
                              >
                                <p className="font-semibold leading-snug line-clamp-2">{h.title}</p>
                                <p className="text-[10px] opacity-80 mt-0.5 truncate">
                                  {formatOperationSummary(h)}
                                </p>
                              </button>
                            );
                          })}

                          {dayEvents.map((evt) => (
                            <button
                              key={evt.id}
                              type="button"
                              onClick={() => setSelectedEvent(evt)}
                              className="w-full text-left p-2 rounded-lg text-[11px] text-white hover:opacity-90 transition-opacity"
                              style={{ backgroundColor: portalConfig.accentColor }}
                            >
                              <p className="font-mono text-[10px] opacity-85 tabular-nums">
                                {evt.startTime}–{evt.endTime}
                              </p>
                              <p className="font-semibold leading-snug line-clamp-2 mt-0.5">
                                {evt.title}
                              </p>
                            </button>
                          ))}

                          {dayRes.map((r) => (
                            <div
                              key={r.id}
                              className="p-2 rounded-lg text-[11px] bg-emerald-50 border border-emerald-200/70 text-emerald-900"
                            >
                              <p className="font-mono text-[10px] opacity-80 tabular-nums">
                                {r.startTime}–{r.endTime}
                              </p>
                              <p className="font-semibold leading-snug line-clamp-2 mt-0.5">
                                {r.title}
                              </p>
                            </div>
                          ))}

                          {dayHolidays.length === 0 && dayEvents.length === 0 && dayRes.length === 0 && (
                            <p className="text-[11px] text-slate-300 md:text-center md:pt-4">
                              Livre
                            </p>
                          )}
                        </div>

                        <button
                          type="button"
                          onClick={() => openReserveForDate(wd.iso)}
                          className="mt-2 pt-2 border-t border-slate-100 text-[10px] font-medium text-slate-400 hover:text-blue-700 inline-flex items-center justify-center gap-1 transition-colors"
                        >
                          <Plus className="h-3 w-3" />
                          <span>Sala</span>
                        </button>
                      </div>
                    );
                  })}
                </div>
              )}
            </section>

            {/* Right Side Panel: Grouped Schedule & Quick Actions */}
            <aside className="xl:col-span-4 bg-white border border-slate-200 rounded-xl overflow-hidden min-w-0 xl:sticky xl:top-6">
              <div className="px-5 py-4 border-b border-slate-100 flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <h2 className="font-display text-base font-bold text-slate-900 truncate">
                    {sideTitle}
                  </h2>
                  <p className="text-xs text-slate-500 mt-0.5 tabular-nums">{sideSubtitle}</p>
                </div>
                {selectedDay && (
                  <button
                    type="button"
                    onClick={() => openReserveForDate(selectedDay)}
                    title="Reservar sala nesta data"
                    className="h-8 px-2.5 rounded-lg border border-slate-200 bg-white text-[11px] font-semibold text-slate-700 hover:border-blue-300 hover:text-blue-700 hover:bg-blue-50/50 inline-flex items-center gap-1 whitespace-nowrap shrink-0 transition-colors"
                  >
                    <CalendarPlus className="h-3.5 w-3.5" />
                    <span>Reservar</span>
                  </button>
                )}
              </div>

              {totalDisplayed === 0 ? (
                <div className="p-8 text-center">
                  <CalendarIcon className="h-7 w-7 text-slate-300 mx-auto mb-2.5" />
                  <p className="text-sm font-medium text-slate-700">Nada agendado</p>
                  <p className="text-xs text-slate-500 mt-1">
                    Nenhum feriado, evento ou reserva encontrado para este período e filtros.
                  </p>
                  {selectedDay && (
                    <button
                      type="button"
                      onClick={() => openReserveForDate(selectedDay)}
                      className="mt-4 inline-flex items-center gap-1.5 h-8 px-3 rounded-lg border border-slate-200 text-xs font-semibold text-slate-800 hover:bg-slate-50"
                    >
                      <Plus className="h-3.5 w-3.5" />
                      <span>Reservar sala em {formatBrShort(selectedDay)}</span>
                    </button>
                  )}
                </div>
              ) : (
                <div className="max-h-[600px] overflow-y-auto divide-y divide-slate-100">
                  {/* Group 1: Holidays & DP schedules */}
                  {displayedHolidays.length > 0 && (
                    <div>
                      <div className="px-5 py-2 bg-slate-50/80 border-b border-slate-100 flex items-center justify-between">
                        <span className="text-[11px] font-semibold text-slate-500">
                          Feriados e funcionamento
                        </span>
                        <span className="text-[11px] text-slate-400 tabular-nums">
                          {displayedHolidays.length}
                        </span>
                      </div>
                      <div className="divide-y divide-slate-100">
                        {displayedHolidays.map((h) => {
                          const optional = isOptionalHoliday(h);
                          return (
                            <button
                              key={h.id}
                              type="button"
                              onClick={() => setSelectedHoliday(h)}
                              className="w-full px-5 py-3.5 text-left hover:bg-slate-50/90 transition-colors flex items-start gap-3"
                            >
                              {renderDateBlock(h.date, optional ? 'amber' : 'rose')}
                              <div className="min-w-0 flex-1">
                                <p className="text-sm font-semibold text-slate-900 leading-snug">
                                  {h.title}
                                </p>
                                <p className="text-xs text-slate-500 mt-1 flex flex-wrap items-center gap-x-1.5 gap-y-0.5">
                                  <span
                                    className={`font-semibold ${
                                      h.operationMode === 'fechado'
                                        ? 'text-rose-700'
                                        : h.operationMode === 'horario_especial'
                                        ? 'text-amber-700'
                                        : 'text-slate-600'
                                    }`}
                                  >
                                    {formatOperationSummary(h)}
                                  </span>
                                  <span aria-hidden="true">·</span>
                                  <span>{SCOPE_SHORT_LABELS[h.scope]}</span>
                                </p>
                                <p className="text-[11px] text-slate-500 mt-1 truncate">
                                  {formatHolidayCoverage(h)}
                                </p>
                              </div>
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  )}

                  {/* Group 2: Corporate Events with inline RSVP */}
                  {displayedEvents.length > 0 && (
                    <div>
                      <div className="px-5 py-2 bg-slate-50/80 border-b border-slate-100 flex items-center justify-between">
                        <span className="text-[11px] font-semibold text-slate-500">
                          Eventos internos
                        </span>
                        <span className="text-[11px] text-slate-400 tabular-nums">
                          {displayedEvents.length}
                        </span>
                      </div>
                      <div className="divide-y divide-slate-100">
                        {displayedEvents.map((evt) => (
                          <div
                            key={evt.id}
                            role="button"
                            tabIndex={0}
                            onClick={() => setSelectedEvent(evt)}
                            onKeyDown={(e) => {
                              if (e.key === 'Enter' || e.key === ' ') {
                                e.preventDefault();
                                setSelectedEvent(evt);
                              }
                            }}
                            className="px-5 py-3.5 hover:bg-slate-50/90 transition-colors flex items-start gap-3 cursor-pointer"
                          >
                            {renderDateBlock(evt.date, 'blue')}
                            <div className="min-w-0 flex-1">
                              <p className="text-sm font-semibold text-slate-900 leading-snug">
                                {evt.title}
                              </p>
                              <p className="text-xs text-slate-500 mt-1 tabular-nums flex flex-wrap items-center gap-x-1.5">
                                <span>
                                  {evt.startTime}–{evt.endTime}
                                </span>
                                <span aria-hidden="true">·</span>
                                <span className="truncate">{evt.location}</span>
                              </p>
                              <div className="mt-2 flex items-center justify-between gap-2">
                                <span className="text-[11px] text-slate-400">{evt.category}</span>
                                <button
                                  type="button"
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    toggleEventRsvp(evt.id);
                                  }}
                                  className={`h-6 px-2.5 rounded-md text-[11px] font-semibold inline-flex items-center gap-1 transition-colors whitespace-nowrap ${
                                    evt.confirmedByMe
                                      ? 'bg-emerald-50 text-emerald-700 border border-emerald-200 hover:bg-emerald-100'
                                      : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                                  }`}
                                >
                                  {evt.confirmedByMe ? (
                                    <>
                                      <Check className="h-3 w-3" />
                                      <span>Confirmado</span>
                                    </>
                                  ) : (
                                    <span>Confirmar</span>
                                  )}
                                </button>
                              </div>
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* Group 3: Room Reservations */}
                  {displayedReservations.length > 0 && (
                    <div>
                      <div className="px-5 py-2 bg-slate-50/80 border-b border-slate-100 flex items-center justify-between">
                        <span className="text-[11px] font-semibold text-slate-500">
                          Reservas de salas
                        </span>
                        <span className="text-[11px] text-slate-400 tabular-nums">
                          {displayedReservations.length}
                        </span>
                      </div>
                      <div className="divide-y divide-slate-100">
                        {displayedReservations.map((res) => {
                          const room = MEETING_ROOMS.find((rm) => rm.id === res.roomId);
                          const emp = getEmployeeById(res.requesterId);
                          return (
                            <div
                              key={res.id}
                              className="px-5 py-3.5 flex items-start gap-3"
                            >
                              {renderDateBlock(res.date, 'emerald')}
                              <div className="min-w-0 flex-1">
                                <p className="text-sm font-semibold text-slate-900 leading-snug">
                                  {res.title}
                                </p>
                                <p className="text-xs text-slate-500 mt-1 tabular-nums flex flex-wrap items-center gap-x-1.5">
                                  <span>
                                    {res.startTime}–{res.endTime}
                                  </span>
                                  <span aria-hidden="true">·</span>
                                  <span className="truncate">{room?.name}</span>
                                </p>
                                <p className="text-[11px] text-slate-500 mt-1 flex items-center gap-1.5">
                                  <span
                                    className={`font-semibold ${
                                      res.status === 'confirmada'
                                        ? 'text-emerald-700'
                                        : 'text-amber-700'
                                    }`}
                                  >
                                    {res.status === 'confirmada' ? 'Confirmada' : 'Pendente'}
                                  </span>
                                  <span aria-hidden="true">·</span>
                                  <span className="truncate">{emp?.name}</span>
                                </p>
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  )}
                </div>
              )}
            </aside>
          </div>
        </div>
      ) : (
        /* Rooms Tab */
        <div className="space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-4">
            {MEETING_ROOMS.map((room) => {
              const upcomingCount = reservations.filter(
                (r) => r.roomId === room.id && r.status !== 'recusada' && r.date >= todayIso
              ).length;
              return (
                <div
                  key={room.id}
                  className="bg-white border border-slate-200 rounded-xl p-5 flex flex-col jrca-subtle-card"
                >
                  <h3 className="font-display text-sm font-bold text-slate-900">{room.name}</h3>
                  <p className="text-xs text-slate-500 mt-0.5">{room.unit}</p>
                  <div className="flex items-center gap-2 text-xs text-slate-700 mt-3 tabular-nums">
                    <Users className="h-3.5 w-3.5 text-slate-400 shrink-0" />
                    <span>{room.capacity} lugares</span>
                    <span aria-hidden="true" className="text-slate-300">
                      ·
                    </span>
                    <span className="text-slate-500">
                      {upcomingCount === 0
                        ? 'Sem reservas próximas'
                        : `${upcomingCount} reserva(s)`}
                    </span>
                  </div>
                  <p className="text-xs text-slate-500 mt-2 flex-1 leading-relaxed">
                    {room.resources.join(' · ')}
                  </p>
                  <button
                    type="button"
                    onClick={() => openReserveForDate(undefined, room.id)}
                    className="mt-4 w-full h-9 rounded-lg border border-slate-200 text-xs font-semibold text-slate-800 hover:bg-slate-50 hover:border-slate-300 transition-colors"
                  >
                    Solicitar reserva
                  </button>
                </div>
              );
            })}
          </div>

          <section className="bg-white border border-slate-200 rounded-xl overflow-hidden">
            <div className="px-5 py-4 border-b border-slate-100 flex items-center justify-between">
              <h2 className="font-display text-base font-bold text-slate-900">
                Reservas programadas
              </h2>
              <span className="text-xs text-slate-500 tabular-nums">
                {reservations.length} registro(s)
              </span>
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
                  {reservations.length === 0 ? (
                    <tr>
                      <td colSpan={5} className="py-10 text-center text-sm text-slate-500">
                        Nenhuma reserva cadastrada.
                      </td>
                    </tr>
                  ) : (
                    reservations
                      .slice()
                      .sort((a, b) => `${a.date} ${a.startTime}`.localeCompare(`${b.date} ${b.startTime}`))
                      .map((res) => {
                        const room = MEETING_ROOMS.find((r) => r.id === res.roomId);
                        const req = getEmployeeById(res.requesterId);
                        return (
                          <tr key={res.id} className="hover:bg-slate-50">
                            <td className="py-3 px-4 font-medium text-slate-900">{res.title}</td>
                            <td className="py-3 px-4 text-xs text-slate-600">{room?.name}</td>
                            <td className="py-3 px-4 text-xs text-slate-600 tabular-nums whitespace-nowrap">
                              {formatBrFull(res.date)} · {res.startTime}–{res.endTime}
                            </td>
                            <td className="py-3 px-4 text-xs text-slate-600">{req?.name}</td>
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
                      })
                  )}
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
            className="px-4 py-2 rounded-lg border border-slate-200 text-xs font-medium text-slate-700 hover:bg-slate-50"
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
                  {formatBrFull(liveSelectedHoliday.date)}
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
                className="px-4 py-2 rounded-lg border border-slate-200 text-xs font-medium text-slate-700 hover:bg-slate-50"
              >
                Fechar
              </button>
              <button
                type="button"
                onClick={() => toggleEventRsvp(liveSelectedEvent.id)}
                className={`px-4 py-2 rounded-lg text-xs font-semibold inline-flex items-center gap-1.5 ${
                  liveSelectedEvent.confirmedByMe
                    ? 'bg-emerald-50 text-emerald-700 border border-emerald-200 hover:bg-emerald-100'
                    : 'text-white'
                }`}
                style={
                  !liveSelectedEvent.confirmedByMe
                    ? { backgroundColor: portalConfig.accentColor }
                    : undefined
                }
              >
                {liveSelectedEvent.confirmedByMe && <CheckCircle2 className="h-3.5 w-3.5" />}
                <span>
                  {liveSelectedEvent.confirmedByMe ? 'Cancelar presença' : 'Confirmar presença'}
                </span>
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
                <span className="tabular-nums">{formatBrFull(liveSelectedEvent.date)}</span>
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
              className="w-full h-9 px-3 rounded-lg border border-slate-300 text-xs font-medium bg-white focus:outline-none focus:border-blue-600"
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
              className="w-full h-9 px-3 rounded-lg border border-slate-300 text-sm focus:outline-none focus:border-blue-600"
            />
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Data</label>
              <SingleDatePicker
                value={roomForm.date}
                onChange={(iso) => setRoomForm({ ...roomForm, date: iso })}
                ariaLabel="Data da reserva"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Início</label>
              <input
                type="time"
                value={roomForm.startTime}
                onChange={(e) => setRoomForm({ ...roomForm, startTime: e.target.value })}
                className="w-full h-9 px-2.5 rounded-lg border border-slate-300 text-xs font-mono tabular-nums focus:outline-none focus:border-blue-600"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Término</label>
              <input
                type="time"
                value={roomForm.endTime}
                onChange={(e) => setRoomForm({ ...roomForm, endTime: e.target.value })}
                className="w-full h-9 px-2.5 rounded-lg border border-slate-300 text-xs font-mono tabular-nums focus:outline-none focus:border-blue-600"
              />
            </div>
          </div>

          {/* Live Room Occupancy Summary */}
          <div className="rounded-lg bg-slate-50 border border-slate-200/80 px-3.5 py-2.5">
            {modalRoomBookings.length === 0 ? (
              <p className="text-xs text-emerald-700 font-medium">
                Sala livre o dia todo em {formatBrFull(roomForm.date)}.
              </p>
            ) : (
              <div className="space-y-1">
                <p className="text-[11px] font-semibold text-slate-600">
                  Horários já ocupados em {formatBrFull(roomForm.date)}:
                </p>
                {modalRoomBookings.map((b) => (
                  <p key={b.id} className="text-xs text-slate-700 tabular-nums">
                    <span className="font-mono font-semibold text-slate-900">
                      {b.startTime}–{b.endTime}
                    </span>{' '}
                    · {b.title}{' '}
                    <span className="text-slate-400">
                      ({b.status === 'confirmada' ? 'confirmada' : 'pendente'})
                    </span>
                  </p>
                ))}
              </div>
            )}
          </div>

          <div className="flex justify-end gap-2 pt-1">
            <button
              type="button"
              onClick={() => setReserveModalOpen(false)}
              className="px-4 py-2 rounded-lg border border-slate-200 text-xs font-medium text-slate-700 hover:bg-slate-50"
            >
              Cancelar
            </button>
            <button
              type="submit"
              className="px-4 py-2 rounded-lg text-xs font-semibold text-white hover:opacity-95"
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
