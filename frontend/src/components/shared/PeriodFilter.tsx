import React, { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import {
  CalendarDays,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  X,
} from 'lucide-react';

export type PeriodPresetId =
  | 'today'
  | 'this_week'
  | 'last_week'
  | '7d'
  | '30d'
  | '90d'
  | 'this_month'
  | 'last_month'
  | 'this_quarter'
  | 'this_year'
  | '12m'
  | 'custom';

export interface PeriodSelection {
  startDate: string; // YYYY-MM-DD
  endDate: string;   // YYYY-MM-DD
  preset?: PeriodPresetId;
  label?: string;
}

const MONTHS_FULL = [
  'janeiro', 'fevereiro', 'março', 'abril', 'maio', 'junho',
  'julho', 'agosto', 'setembro', 'outubro', 'novembro', 'dezembro',
];

const MONTHS_SHORT = [
  'jan', 'fev', 'mar', 'abr', 'mai', 'jun',
  'jul', 'ago', 'set', 'out', 'nov', 'dez',
];

const WEEKDAYS_SHORT = ['Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb', 'Dom'];

function pad2(n: number): string {
  return String(n).padStart(2, '0');
}

function capitalize(s: string): string {
  return s ? s.charAt(0).toUpperCase() + s.slice(1) : s;
}

export function toIsoDate(date: Date): string {
  return `${date.getFullYear()}-${pad2(date.getMonth() + 1)}-${pad2(date.getDate())}`;
}

export function parseIsoDate(iso: string): Date {
  const [y, m, d] = iso.slice(0, 10).split('-').map(Number);
  return new Date(y, (m || 1) - 1, d || 1);
}

function addDays(date: Date, days: number): Date {
  return new Date(date.getFullYear(), date.getMonth(), date.getDate() + days);
}

function startOfMonth(year: number, monthIndex: number): Date {
  return new Date(year, monthIndex, 1);
}

function endOfMonth(year: number, monthIndex: number): Date {
  return new Date(year, monthIndex + 1, 0);
}

function startOfIsoWeek(date: Date): Date {
  const day = date.getDay(); // 0 = Sun, 1 = Mon ...
  const diff = day === 0 ? -6 : 1 - day;
  return new Date(date.getFullYear(), date.getMonth(), date.getDate() + diff);
}

function endOfIsoWeek(date: Date): Date {
  return addDays(startOfIsoWeek(date), 6);
}

export function getIsoWeekNumber(date: Date): number {
  const target = new Date(date.getFullYear(), date.getMonth(), date.getDate());
  const dayNr = (target.getDay() + 6) % 7;
  target.setDate(target.getDate() - dayNr + 3);
  const firstThursday = new Date(target.getFullYear(), 0, 4);
  const firstDayNr = (firstThursday.getDay() + 6) % 7;
  firstThursday.setDate(firstThursday.getDate() - firstDayNr + 3);
  const diff = target.getTime() - firstThursday.getTime();
  return 1 + Math.round(diff / (7 * 24 * 60 * 60 * 1000));
}

export function getRangeDayCount(startIso: string, endIso: string): number {
  const s = parseIsoDate(startIso);
  const e = parseIsoDate(endIso);
  const utcS = Date.UTC(s.getFullYear(), s.getMonth(), s.getDate());
  const utcE = Date.UTC(e.getFullYear(), e.getMonth(), e.getDate());
  return Math.max(1, Math.round((utcE - utcS) / 86400000) + 1);
}

function isoToBr(iso: string): string {
  const [y, m, d] = iso.slice(0, 10).split('-');
  return `${d}/${m}/${y}`;
}

function parseBrToIso(value: string): string | null {
  const clean = value.trim();
  const match = clean.match(/^(\d{2})\/(\d{2})\/(\d{4})$/);
  if (!match) return null;
  const d = Number(match[1]);
  const m = Number(match[2]);
  const y = Number(match[3]);
  if (y < 2000 || y > 2100 || m < 1 || m > 12 || d < 1 || d > 31) return null;
  const test = new Date(y, m - 1, d);
  if (test.getFullYear() !== y || test.getMonth() !== m - 1 || test.getDate() !== d) {
    return null;
  }
  return toIsoDate(test);
}

function formatShortRange(startIso: string, endIso: string): string {
  const s = parseIsoDate(startIso);
  const e = parseIsoDate(endIso);
  if (startIso === endIso) {
    return `${pad2(s.getDate())} ${MONTHS_SHORT[s.getMonth()]} ${s.getFullYear()}`;
  }
  const sameYear = s.getFullYear() === e.getFullYear();
  const sameMonth = sameYear && s.getMonth() === e.getMonth();
  if (sameMonth) {
    return `${pad2(s.getDate())} – ${pad2(e.getDate())} ${MONTHS_SHORT[e.getMonth()]} ${e.getFullYear()}`;
  }
  if (sameYear) {
    return `${pad2(s.getDate())} ${MONTHS_SHORT[s.getMonth()]} – ${pad2(e.getDate())} ${MONTHS_SHORT[e.getMonth()]} ${e.getFullYear()}`;
  }
  return `${pad2(s.getDate())} ${MONTHS_SHORT[s.getMonth()]} ${s.getFullYear()} – ${pad2(e.getDate())} ${MONTHS_SHORT[e.getMonth()]} ${e.getFullYear()}`;
}

function isFullMonth(startIso: string, endIso: string): { year: number; month: number } | null {
  const s = parseIsoDate(startIso);
  const e = parseIsoDate(endIso);
  if (
    s.getFullYear() === e.getFullYear() &&
    s.getMonth() === e.getMonth() &&
    s.getDate() === 1 &&
    e.getDate() === endOfMonth(s.getFullYear(), s.getMonth()).getDate()
  ) {
    return { year: s.getFullYear(), month: s.getMonth() + 1 };
  }
  return null;
}

function isFullYear(startIso: string, endIso: string): number | null {
  const s = parseIsoDate(startIso);
  const e = parseIsoDate(endIso);
  if (
    s.getFullYear() === e.getFullYear() &&
    s.getMonth() === 0 &&
    s.getDate() === 1 &&
    e.getMonth() === 11 &&
    e.getDate() === 31
  ) {
    return s.getFullYear();
  }
  return null;
}

function isFullIsoWeek(startIso: string, endIso: string): number | null {
  const s = parseIsoDate(startIso);
  const e = parseIsoDate(endIso);
  if (s.getDay() === 1 && e.getDay() === 0 && getRangeDayCount(startIso, endIso) === 7) {
    return getIsoWeekNumber(s);
  }
  return null;
}

export function createPresetPeriod(preset: Exclude<PeriodPresetId, 'custom'>, today?: Date): PeriodSelection {
  const ref = today ? new Date(today.getFullYear(), today.getMonth(), today.getDate()) : new Date();
  const base = new Date(ref.getFullYear(), ref.getMonth(), ref.getDate());
  const y = base.getFullYear();
  const m = base.getMonth();

  switch (preset) {
    case 'today':
      return { startDate: toIsoDate(base), endDate: toIsoDate(base), preset: 'today', label: 'Hoje' };
    case 'this_week':
      return {
        startDate: toIsoDate(startOfIsoWeek(base)),
        endDate: toIsoDate(endOfIsoWeek(base)),
        preset: 'this_week',
        label: 'Esta semana',
      };
    case 'last_week': {
      const prev = addDays(startOfIsoWeek(base), -7);
      return {
        startDate: toIsoDate(prev),
        endDate: toIsoDate(addDays(prev, 6)),
        preset: 'last_week',
        label: 'Semana passada',
      };
    }
    case '7d':
      return {
        startDate: toIsoDate(addDays(base, -6)),
        endDate: toIsoDate(base),
        preset: '7d',
        label: 'Últimos 7 dias',
      };
    case '30d':
      return {
        startDate: toIsoDate(addDays(base, -29)),
        endDate: toIsoDate(base),
        preset: '30d',
        label: 'Últimos 30 dias',
      };
    case '90d':
      return {
        startDate: toIsoDate(addDays(base, -89)),
        endDate: toIsoDate(base),
        preset: '90d',
        label: 'Últimos 90 dias',
      };
    case 'this_month':
      return {
        startDate: toIsoDate(startOfMonth(y, m)),
        endDate: toIsoDate(endOfMonth(y, m)),
        preset: 'this_month',
        label: 'Mês atual',
      };
    case 'last_month': {
      const pm = m === 0 ? 11 : m - 1;
      const py = m === 0 ? y - 1 : y;
      return {
        startDate: toIsoDate(startOfMonth(py, pm)),
        endDate: toIsoDate(endOfMonth(py, pm)),
        preset: 'last_month',
        label: 'Mês anterior',
      };
    }
    case 'this_quarter': {
      const qStart = Math.floor(m / 3) * 3;
      const qIndex = Math.floor(m / 3) + 1;
      return {
        startDate: toIsoDate(startOfMonth(y, qStart)),
        endDate: toIsoDate(endOfMonth(y, qStart + 2)),
        preset: 'this_quarter',
        label: `${qIndex}º trimestre ${y}`,
      };
    }
    case 'this_year':
      return {
        startDate: `${y}-01-01`,
        endDate: `${y}-12-31`,
        preset: 'this_year',
        label: 'Ano atual',
      };
    case '12m':
      return {
        startDate: toIsoDate(addDays(base, -364)),
        endDate: toIsoDate(base),
        preset: '12m',
        label: 'Últimos 12 meses',
      };
  }
}

/** Retorna true se a data ISO (YYYY-MM-DD) cai no período selecionado. */
export const dateInPeriod = (isoDate: string | undefined, sel: PeriodSelection | null): boolean => {
  if (!sel) return true;
  if (!isoDate) return false;
  const d = isoDate.slice(0, 10);
  if (!/^\d{4}-\d{2}-\d{2}$/.test(d)) return true;
  return d >= sel.startDate && d <= sel.endDate;
};

export function getPeriodDisplay(sel: PeriodSelection | null): { title: string; subtitle: string | null } {
  if (!sel) return { title: 'Todos os períodos', subtitle: null };
  const rangeText = formatShortRange(sel.startDate, sel.endDate);

  if (sel.label && sel.preset && sel.preset !== 'custom') {
    if (sel.preset === 'this_month' || sel.preset === 'last_month') {
      const fm = isFullMonth(sel.startDate, sel.endDate);
      if (fm) return { title: sel.label, subtitle: `${MONTHS_SHORT[fm.month - 1]}/${fm.year}` };
    }
    if (sel.preset === 'this_year') {
      const fy = isFullYear(sel.startDate, sel.endDate);
      if (fy) return { title: sel.label, subtitle: String(fy) };
    }
    return { title: sel.label, subtitle: rangeText };
  }

  const fullYear = isFullYear(sel.startDate, sel.endDate);
  if (fullYear) {
    return { title: `Ano de ${fullYear}`, subtitle: `01 jan – 31 dez` };
  }
  const fullMonth = isFullMonth(sel.startDate, sel.endDate);
  if (fullMonth) {
    return {
      title: `${capitalize(MONTHS_FULL[fullMonth.month - 1])} de ${fullMonth.year}`,
      subtitle: null,
    };
  }
  const weekNum = isFullIsoWeek(sel.startDate, sel.endDate);
  if (weekNum) {
    return { title: `Semana ${weekNum}`, subtitle: rangeText };
  }
  return { title: rangeText, subtitle: null };
}

interface PresetGroup {
  heading: string;
  items: Array<{ id: Exclude<PeriodPresetId, 'custom'>; label: string }>;
}

const PRESET_GROUPS: PresetGroup[] = [
  {
    heading: 'Atalhos rápidos',
    items: [
      { id: 'today', label: 'Hoje' },
      { id: 'this_week', label: 'Esta semana' },
      { id: 'last_week', label: 'Semana passada' },
      { id: '7d', label: 'Últimos 7 dias' },
      { id: '30d', label: 'Últimos 30 dias' },
      { id: '90d', label: 'Últimos 90 dias' },
    ],
  },
  {
    heading: 'Períodos fechados',
    items: [
      { id: 'this_month', label: 'Mês atual' },
      { id: 'last_month', label: 'Mês anterior' },
      { id: 'this_quarter', label: 'Trimestre atual' },
      { id: 'this_year', label: 'Ano atual' },
      { id: '12m', label: 'Últimos 12 meses' },
    ],
  },
];

interface MonthGridProps {
  year: number;
  monthIndex: number; // 0-11
  todayIso: string;
  rangeStart: string | null;
  rangeEnd: string | null;
  hoverDate: string | null;
  onSelectDate: (iso: string) => void;
  onHoverDate: (iso: string | null) => void;
  onSelectWeek: (startIso: string, endIso: string, weekNum: number) => void;
  onClickMonthTitle?: () => void;
}

const MonthGrid: React.FC<MonthGridProps> = ({
  year,
  monthIndex,
  todayIso,
  rangeStart,
  rangeEnd,
  hoverDate,
  onSelectDate,
  onHoverDate,
  onSelectWeek,
  onClickMonthTitle,
}) => {
  const [hoveredWeek, setHoveredWeek] = useState<number | null>(null);

  const weeks = useMemo(() => {
    const first = startOfMonth(year, monthIndex);
    const last = endOfMonth(year, monthIndex);
    let cursor = startOfIsoWeek(first);
    const result: Array<{ weekNum: number; startIso: string; endIso: string; days: Array<{ iso: string; day: number; inMonth: boolean; isWeekend: boolean }> }> = [];

    while (cursor <= last || result.length === 0) {
      const days: Array<{ iso: string; day: number; inMonth: boolean; isWeekend: boolean }> = [];
      const weekStartIso = toIsoDate(cursor);
      const weekNum = getIsoWeekNumber(cursor);
      for (let i = 0; i < 7; i++) {
        const d = addDays(cursor, i);
        days.push({
          iso: toIsoDate(d),
          day: d.getDate(),
          inMonth: d.getMonth() === monthIndex,
          isWeekend: i >= 5,
        });
      }
      result.push({
        weekNum,
        startIso: weekStartIso,
        endIso: days[6].iso,
        days,
      });
      cursor = addDays(cursor, 7);
    }
    return result;
  }, [year, monthIndex]);

  // Compute effective preview range when only startDate has been picked
  const effStart = (() => {
    if (!rangeStart) return null;
    if (rangeEnd) return rangeStart <= rangeEnd ? rangeStart : rangeEnd;
    if (hoverDate) return rangeStart <= hoverDate ? rangeStart : hoverDate;
    return rangeStart;
  })();

  const effEnd = (() => {
    if (!rangeStart) return null;
    if (rangeEnd) return rangeStart <= rangeEnd ? rangeEnd : rangeStart;
    if (hoverDate) return rangeStart <= hoverDate ? hoverDate : rangeStart;
    return rangeStart;
  })();

  return (
    <div className="w-full md:w-auto md:min-w-[268px] select-none">
      <div className="flex items-center justify-center h-8 mb-1.5 sm:mb-2">
        {onClickMonthTitle ? (
          <button
            type="button"
            onClick={onClickMonthTitle}
            className="text-sm font-semibold text-slate-900 hover:text-blue-700 hover:bg-slate-100 px-2.5 py-1 rounded-md transition-colors whitespace-nowrap"
          >
            {capitalize(MONTHS_FULL[monthIndex])} {year}
          </button>
        ) : (
          <span className="text-sm font-semibold text-slate-900 whitespace-nowrap">
            {capitalize(MONTHS_FULL[monthIndex])} {year}
          </span>
        )}
      </div>

      <div className="grid grid-cols-[28px_repeat(7,1fr)] sm:grid-cols-[34px_repeat(7,1fr)] items-center mb-1">
        <span className="text-[9px] sm:text-[10px] font-medium text-slate-400 text-center" title="Número da semana (clique para selecionar a semana)">
          Sem
        </span>
        {WEEKDAYS_SHORT.map((wd, idx) => (
          <span
            key={wd}
            className={`text-[10px] sm:text-[11px] font-medium text-center py-1 ${idx >= 5 ? 'text-slate-400' : 'text-slate-500'}`}
          >
            {wd}
          </span>
        ))}
      </div>

      <div className="space-y-0.5">
        {weeks.map((week, wIdx) => {
          const isWeekHovered = hoveredWeek === wIdx;
          const isExactWeekSelected = effStart === week.startIso && effEnd === week.endIso;
          return (
            <div
              key={`${week.startIso}-${wIdx}`}
              className={`grid grid-cols-[28px_repeat(7,1fr)] sm:grid-cols-[34px_repeat(7,1fr)] items-center rounded-lg transition-colors ${
                isWeekHovered ? 'bg-blue-50/80' : ''
              }`}
            >
              <button
                type="button"
                onClick={() => onSelectWeek(week.startIso, week.endIso, week.weekNum)}
                onMouseEnter={() => setHoveredWeek(wIdx)}
                onMouseLeave={() => setHoveredWeek(null)}
                title={`Selecionar semana ${week.weekNum} (${isoToBr(week.startIso)} – ${isoToBr(week.endIso)})`}
                className={`h-8 sm:h-8 text-[9px] sm:text-[10px] font-mono tabular-nums font-medium rounded-md transition-colors flex items-center justify-center ${
                  isExactWeekSelected
                    ? 'bg-blue-100 text-blue-800 font-semibold'
                    : isWeekHovered
                    ? 'bg-blue-100/80 text-blue-800'
                    : 'text-slate-400 hover:text-blue-700 hover:bg-blue-50'
                }`}
              >
                S{pad2(week.weekNum)}
              </button>

              {week.days.map((d, dIdx) => {
                const isStart = !!effStart && d.iso === effStart;
                const isEnd = !!effEnd && d.iso === effEnd;
                const isSingle = isStart && isEnd;
                const inRange = !!effStart && !!effEnd && d.iso > effStart && d.iso < effEnd;
                const isToday = d.iso === todayIso;
                const showLeftBand = inRange || (isEnd && !isSingle);
                const showRightBand = inRange || (isStart && !isSingle);

                return (
                  <div
                    key={d.iso}
                    className={`relative h-8 flex items-center justify-center ${
                      showLeftBand && showRightBand
                        ? 'bg-blue-50'
                        : showLeftBand
                        ? 'bg-gradient-to-r from-blue-50 from-50% to-transparent to-50%'
                        : showRightBand
                        ? 'bg-gradient-to-l from-blue-50 from-50% to-transparent to-50%'
                        : ''
                    } ${dIdx === 0 && inRange ? 'rounded-l-md' : ''} ${dIdx === 6 && inRange ? 'rounded-r-md' : ''}`}
                  >
                    <button
                      type="button"
                      onClick={() => onSelectDate(d.iso)}
                      onMouseEnter={() => onHoverDate(d.iso)}
                      onMouseLeave={() => onHoverDate(null)}
                      aria-label={`${isoToBr(d.iso)}${isToday ? ' (Hoje)' : ''}`}
                      aria-pressed={isStart || isEnd || inRange}
                      className={`relative z-10 w-full max-w-9 h-8 sm:w-8 sm:h-8 flex items-center justify-center text-xs tabular-nums transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 focus-visible:ring-offset-1 ${
                        isStart || isEnd
                          ? 'bg-blue-700 text-white font-semibold rounded-lg shadow-xs'
                          : inRange
                          ? d.inMonth
                            ? 'text-blue-900 font-medium rounded-md hover:bg-blue-100'
                            : 'text-blue-400 font-normal rounded-md hover:bg-blue-100'
                          : !d.inMonth
                          ? 'text-slate-300 font-normal rounded-lg hover:bg-slate-100 hover:text-slate-600'
                          : d.isWeekend
                          ? 'text-slate-500 font-normal rounded-lg hover:bg-slate-100 hover:text-slate-900'
                          : 'text-slate-800 font-medium rounded-lg hover:bg-slate-100 hover:text-slate-950'
                      }`}
                    >
                      {d.day}
                      {isToday && (
                        <span
                          aria-hidden="true"
                          className={`absolute bottom-1 left-1/2 -translate-x-1/2 h-1 w-1 rounded-full ${
                            isStart || isEnd ? 'bg-white' : 'bg-blue-600'
                          }`}
                        />
                      )}
                    </button>
                  </div>
                );
              })}
            </div>
          );
        })}
      </div>
    </div>
  );
};

interface PeriodFilterProps {
  value: PeriodSelection | null;
  onChange: (value: PeriodSelection | null) => void;
  /** Permite limpar o filtro ("Todos os períodos"). Default: true. */
  allowAll?: boolean;
  /** Alinhamento preferencial do popover em relação ao botão. */
  align?: 'left' | 'right';
  /** Data de referência para "Hoje", "Mês atual", etc. */
  today?: Date;
}

export const PeriodFilter: React.FC<PeriodFilterProps> = ({
  value,
  onChange,
  allowAll = true,
  align = 'right',
  today,
}) => {
  const refDate = useMemo(() => {
    const r = today ? new Date(today.getFullYear(), today.getMonth(), today.getDate()) : new Date();
    return new Date(r.getFullYear(), r.getMonth(), r.getDate());
  }, [today]);

  const todayIso = useMemo(() => toIsoDate(refDate), [refDate]);

  const [open, setOpen] = useState(false);
  const [viewMode, setViewMode] = useState<'days' | 'months' | 'years'>('days');

  // Anchor month displayed on the LEFT side of the dual-month view
  const [viewYear, setViewYear] = useState(refDate.getFullYear());
  const [viewMonth, setViewMonth] = useState(refDate.getMonth());

  // Draft range while editing inside the popover
  const [draftStart, setDraftStart] = useState<string | null>(value?.startDate ?? null);
  const [draftEnd, setDraftEnd] = useState<string | null>(value?.endDate ?? null);
  const [draftPreset, setDraftPreset] = useState<PeriodPresetId | undefined>(value?.preset);
  const [draftLabel, setDraftLabel] = useState<string | undefined>(value?.label);
  const [hoverDate, setHoverDate] = useState<string | null>(null);
  const [isPickingEnd, setIsPickingEnd] = useState(false);

  // Manual text inputs (DD/MM/AAAA)
  const [startInput, setStartInput] = useState('');
  const [endInput, setEndInput] = useState('');
  const [inputError, setInputError] = useState<string | null>(null);

  const triggerRef = useRef<HTMLButtonElement>(null);
  const popoverRef = useRef<HTMLDivElement>(null);
  const [coords, setCoords] = useState<{ top: number; left: number; isMobile: boolean }>({
    top: 0,
    left: 0,
    isMobile: false,
  });

  // Reset draft whenever opening
  useEffect(() => {
    if (!open) return;
    setViewMode('days');
    setHoverDate(null);
    setIsPickingEnd(false);
    setInputError(null);

    if (value) {
      setDraftStart(value.startDate);
      setDraftEnd(value.endDate);
      setDraftPreset(value.preset);
      setDraftLabel(value.label);
      setStartInput(isoToBr(value.startDate));
      setEndInput(isoToBr(value.endDate));
      const endD = parseIsoDate(value.endDate);
      const isMobileNow = window.innerWidth < 768;
      // Mobile shows 1 month -> open directly on end month; desktop shows 2 months
      const anchor = isMobileNow
        ? new Date(endD.getFullYear(), endD.getMonth(), 1)
        : new Date(endD.getFullYear(), endD.getMonth() - 1, 1);
      setViewYear(anchor.getFullYear());
      setViewMonth(anchor.getMonth());
    } else {
      setDraftStart(null);
      setDraftEnd(null);
      setDraftPreset(undefined);
      setDraftLabel(undefined);
      setStartInput('');
      setEndInput('');
      const isMobileNow = window.innerWidth < 768;
      const anchor = isMobileNow
        ? new Date(refDate.getFullYear(), refDate.getMonth(), 1)
        : new Date(refDate.getFullYear(), refDate.getMonth() - 1, 1);
      setViewYear(anchor.getFullYear());
      setViewMonth(anchor.getMonth());
    }
  }, [open, value, refDate]);

  // Keep manual text inputs synced when calendar clicks update draft dates
  useEffect(() => {
    setStartInput(draftStart ? isoToBr(draftStart) : '');
    setEndInput(draftEnd ? isoToBr(draftEnd) : '');
    setInputError(null);
  }, [draftStart, draftEnd]);

  const updatePosition = useCallback(() => {
    const btn = triggerRef.current;
    if (!btn) return;
    const isMobile = window.innerWidth < 768;
    if (isMobile) {
      setCoords({ top: 0, left: 0, isMobile: true });
      return;
    }
    const rect = btn.getBoundingClientRect();
    const popWidth = popoverRef.current?.offsetWidth || 780;
    const popHeight = popoverRef.current?.offsetHeight || 470;
    const margin = 12;

    let left = align === 'right' ? rect.right - popWidth : rect.left;
    if (left + popWidth > window.innerWidth - margin) {
      left = window.innerWidth - popWidth - margin;
    }
    if (left < margin) {
      left = margin;
    }

    let top = rect.bottom + 8;
    if (top + popHeight > window.innerHeight - margin) {
      const above = rect.top - popHeight - 8;
      top = above >= margin ? above : Math.max(margin, window.innerHeight - popHeight - margin);
    }

    setCoords({ top, left, isMobile: false });
  }, [align]);

  useLayoutEffect(() => {
    if (!open) return;
    updatePosition();
    const frame = requestAnimationFrame(updatePosition);
    window.addEventListener('resize', updatePosition);
    window.addEventListener('scroll', updatePosition, true);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener('resize', updatePosition);
      window.removeEventListener('scroll', updatePosition, true);
    };
  }, [open, viewMode, updatePosition]);

  // Close on Escape and outside click
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setOpen(false);
        triggerRef.current?.focus();
      }
    };
    const onDown = (e: MouseEvent) => {
      const target = e.target as Node;
      if (
        popoverRef.current &&
        !popoverRef.current.contains(target) &&
        triggerRef.current &&
        !triggerRef.current.contains(target)
      ) {
        setOpen(false);
      }
    };
    document.addEventListener('keydown', onKey);
    document.addEventListener('mousedown', onDown);
    return () => {
      document.removeEventListener('keydown', onKey);
      document.removeEventListener('mousedown', onDown);
    };
  }, [open]);

  const secondMonth = useMemo(() => {
    const next = new Date(viewYear, viewMonth + 1, 1);
    return { year: next.getFullYear(), month: next.getMonth() };
  }, [viewYear, viewMonth]);

  const handleShiftMonth = (delta: number) => {
    const next = new Date(viewYear, viewMonth + delta, 1);
    setViewYear(next.getFullYear());
    setViewMonth(next.getMonth());
  };

  const handleSelectDate = (iso: string) => {
    setDraftPreset('custom');
    setDraftLabel(undefined);
    if (!isPickingEnd || !draftStart) {
      setDraftStart(iso);
      setDraftEnd(null);
      setIsPickingEnd(true);
    } else {
      if (iso < draftStart) {
        setDraftStart(iso);
        setDraftEnd(draftStart);
      } else {
        setDraftEnd(iso);
      }
      setIsPickingEnd(false);
    }
  };

  const handleSelectWeek = (startIso: string, endIso: string, weekNum: number) => {
    setDraftStart(startIso);
    setDraftEnd(endIso);
    setDraftPreset('custom');
    setDraftLabel(`Semana ${weekNum}`);
    setIsPickingEnd(false);
  };

  const handleSelectMonthTile = (year: number, monthIdx: number) => {
    const s = toIsoDate(startOfMonth(year, monthIdx));
    const e = toIsoDate(endOfMonth(year, monthIdx));
    setDraftStart(s);
    setDraftEnd(e);
    setDraftPreset('custom');
    setDraftLabel(`${capitalize(MONTHS_FULL[monthIdx])} de ${year}`);
    setIsPickingEnd(false);
    setViewYear(year);
    setViewMonth(monthIdx);
    setViewMode('days');
  };

  const handleSelectYearTile = (year: number) => {
    setDraftStart(`${year}-01-01`);
    setDraftEnd(`${year}-12-31`);
    setDraftPreset('custom');
    setDraftLabel(`Ano de ${year}`);
    setIsPickingEnd(false);
    setViewYear(year);
    setViewMode('months');
  };

  const handleApplyPreset = (preset: Exclude<PeriodPresetId, 'custom'>) => {
    const sel = createPresetPeriod(preset, refDate);
    onChange(sel);
    setOpen(false);
  };

  const handleManualInput = (field: 'start' | 'end', raw: string) => {
    // Auto-insert slashes while typing digits
    const digits = raw.replace(/\D/g, '').slice(0, 8);
    let formatted = digits;
    if (digits.length > 4) {
      formatted = `${digits.slice(0, 2)}/${digits.slice(2, 4)}/${digits.slice(4)}`;
    } else if (digits.length > 2) {
      formatted = `${digits.slice(0, 2)}/${digits.slice(2)}`;
    }
    if (field === 'start') setStartInput(formatted);
    else setEndInput(formatted);
    setInputError(null);

    if (formatted.length === 10) {
      const parsed = parseBrToIso(formatted);
      if (!parsed) {
        setInputError('Data inválida');
        return;
      }
      setDraftPreset('custom');
      setDraftLabel(undefined);
      if (field === 'start') {
        setDraftStart(parsed);
        if (draftEnd && parsed > draftEnd) setDraftEnd(parsed);
        const d = parseIsoDate(parsed);
        setViewYear(d.getFullYear());
        setViewMonth(d.getMonth());
      } else {
        setDraftEnd(parsed);
        if (draftStart && parsed < draftStart) setDraftStart(parsed);
      }
      setIsPickingEnd(false);
    }
  };

  const handleApplyDraft = () => {
    if (!draftStart) {
      if (allowAll) {
        onChange(null);
        setOpen(false);
      }
      return;
    }
    const finalStart = draftEnd && draftEnd < draftStart ? draftEnd : draftStart;
    const finalEnd = draftEnd ? (draftEnd < draftStart ? draftStart : draftEnd) : draftStart;
    onChange({
      startDate: finalStart,
      endDate: finalEnd,
      preset: draftPreset || 'custom',
      label: draftLabel,
    });
    setOpen(false);
  };

  const isPresetActive = (presetId: Exclude<PeriodPresetId, 'custom'>): boolean => {
    if (!value) return false;
    if (value.preset === presetId) return true;
    const p = createPresetPeriod(presetId, refDate);
    return value.startDate === p.startDate && value.endDate === p.endDate;
  };

  const display = getPeriodDisplay(value);
  const draftDurationDays = draftStart ? getRangeDayCount(draftStart, draftEnd || draftStart) : 0;
  const draftWeeks = Math.ceil(draftDurationDays / 7);
  const yearsWindowStart = Math.floor(viewYear / 12) * 12;

  return (
    <div className="relative inline-flex items-center max-w-full min-w-0">
      <button
        ref={triggerRef}
        type="button"
        onClick={() => setOpen((o) => !o)}
        aria-haspopup="dialog"
        aria-expanded={open}
        aria-label="Selecionar período no calendário"
        className={`h-9 max-w-full pl-3 pr-2.5 rounded-lg border text-xs font-medium inline-flex items-center gap-2 transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600/40 ${
          open
            ? 'bg-white border-blue-600 ring-2 ring-blue-100 text-slate-900'
            : value
            ? 'bg-white border-slate-300 text-slate-900 hover:border-slate-400 shadow-2xs'
            : 'bg-white border-slate-200 text-slate-600 hover:border-slate-300 hover:text-slate-900 shadow-2xs'
        }`}
      >
        <CalendarDays
          className={`h-3.5 w-3.5 shrink-0 ${value || open ? 'text-blue-700' : 'text-slate-400'}`}
        />
        <span className="font-semibold text-slate-900 truncate">{display.title}</span>
        {display.subtitle && (
          <>
            <span aria-hidden="true" className="hidden sm:inline text-slate-300">
              ·
            </span>
            <span className="hidden sm:inline text-slate-500 font-normal tabular-nums">
              {display.subtitle}
            </span>
          </>
        )}
        {allowAll && value && (
          <span
            role="button"
            tabIndex={0}
            aria-label="Limpar filtro de período"
            onClick={(e) => {
              e.stopPropagation();
              onChange(null);
            }}
            onKeyDown={(e) => {
              if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault();
                e.stopPropagation();
                onChange(null);
              }
            }}
            className="ml-0.5 p-0.5 rounded text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition-colors"
          >
            <X className="h-3.5 w-3.5" />
          </span>
        )}
        <ChevronDown
          className={`h-3.5 w-3.5 text-slate-400 shrink-0 transition-transform duration-150 ${
            open ? 'rotate-180 text-slate-700' : ''
          }`}
        />
      </button>

      {open &&
        createPortal(
          <>
            {coords.isMobile && (
              <div
                aria-hidden="true"
                onClick={() => setOpen(false)}
                className="fixed inset-0 z-[70] bg-slate-950/35 backdrop-blur-[1px]"
              />
            )}
            <div
              ref={popoverRef}
              role="dialog"
              aria-label="Seletor de período e calendário"
              style={
                coords.isMobile
                  ? undefined
                  : { top: `${coords.top}px`, left: `${coords.left}px` }
              }
              className={`${
                coords.isMobile
                  ? 'fixed inset-x-0 bottom-0 max-h-[86dvh] rounded-t-2xl border-t border-x z-[71] flex flex-col'
                  : 'fixed z-[71] rounded-xl border flex flex-row max-w-[820px] w-auto animate-popover-in'
              } bg-white border-slate-200 shadow-[0_20px_50px_-14px_rgba(15,23,42,0.28)] overflow-hidden`}
            >
              {/* Mobile Pinned Handle + Header */}
              <div className="md:hidden shrink-0 px-4 pt-2 pb-2 border-b border-slate-100 bg-white">
                <div className="w-9 h-1 rounded-full bg-slate-200 mx-auto mb-2" aria-hidden="true" />
                <div className="flex items-center justify-between gap-2">
                  <span className="text-sm font-semibold text-slate-900">Selecionar período</span>
                  <button
                    type="button"
                    onClick={() => setOpen(false)}
                    aria-label="Fechar calendário"
                    className="h-8 w-8 rounded-lg flex items-center justify-center text-slate-500 hover:bg-slate-100"
                  >
                    <X className="h-4 w-4" />
                  </button>
                </div>
              </div>

              {/* Presets Sidebar (desktop) / Compact horizontal chips (mobile) */}
              <div className="md:w-48 bg-slate-50/90 border-b md:border-b-0 md:border-r border-slate-200 px-3 py-2.5 md:p-3 flex flex-col shrink-0">
                <div className="flex md:flex-col gap-1.5 md:gap-0 overflow-x-auto md:overflow-visible -mx-1 px-1 pb-0.5 md:mx-0 md:px-0 md:pb-0">
                  {allowAll && (
                    <button
                      type="button"
                      onClick={() => {
                        onChange(null);
                        setOpen(false);
                      }}
                      className={`text-left px-2.5 py-1.5 rounded-lg text-[11px] md:text-xs font-medium whitespace-nowrap shrink-0 transition-colors ${
                        !value
                          ? 'bg-blue-700 text-white shadow-2xs'
                          : 'bg-white md:bg-transparent border border-slate-200 md:border-0 text-slate-700 hover:bg-slate-200/70 hover:text-slate-950'
                      }`}
                    >
                      Todos
                    </button>
                  )}

                  {PRESET_GROUPS.map((group) => (
                    <div
                      key={group.heading}
                      className="flex md:flex-col gap-1.5 md:gap-0.5 shrink-0 md:mt-3 md:pt-2.5 md:border-t md:border-slate-200/80 first:md:mt-0 first:md:pt-0 first:md:border-t-0"
                    >
                      <span className="hidden md:block px-2.5 mb-1 text-[10px] font-semibold text-slate-400">
                        {group.heading}
                      </span>
                      {group.items.map((item) => {
                        const active = isPresetActive(item.id);
                        return (
                          <button
                            key={item.id}
                            type="button"
                            onClick={() => handleApplyPreset(item.id)}
                            className={`text-left px-2.5 py-1.5 rounded-lg text-[11px] md:text-xs font-medium whitespace-nowrap shrink-0 transition-colors ${
                              active
                                ? 'bg-blue-700 text-white shadow-2xs'
                                : 'bg-white md:bg-transparent border border-slate-200 md:border-0 text-slate-700 hover:bg-slate-200/70 hover:text-slate-950'
                            }`}
                          >
                            {item.label}
                          </button>
                        );
                      })}
                    </div>
                  ))}
                </div>
              </div>

              {/* Right Calendar Workspace */}
              <div className="flex flex-col flex-1 min-w-0 min-h-0">
                {/* Calendar Header Controls */}
                <div className="px-3 sm:px-4 pt-2.5 pb-2 border-b border-slate-100 flex items-center justify-between gap-2 shrink-0">
                  <div className="inline-flex items-center gap-0.5 p-0.5 bg-slate-100 rounded-lg">
                    {(
                      [
                        ['days', 'Dias'],
                        ['months', 'Meses'],
                        ['years', 'Anos'],
                      ] as const
                    ).map(([mode, lbl]) => (
                      <button
                        key={mode}
                        type="button"
                        onClick={() => setViewMode(mode)}
                        className={`px-2.5 py-1 rounded-md text-[11px] font-semibold transition-colors whitespace-nowrap ${
                          viewMode === mode
                            ? 'bg-white text-slate-900 shadow-2xs'
                            : 'text-slate-600 hover:text-slate-900'
                        }`}
                      >
                        {lbl}
                      </button>
                    ))}
                  </div>

                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      onClick={() => {
                        if (viewMode === 'days') handleShiftMonth(-1);
                        else if (viewMode === 'months') setViewYear((y) => y - 1);
                        else setViewYear((y) => y - 12);
                      }}
                      aria-label={viewMode === 'days' ? 'Mês anterior' : viewMode === 'months' ? 'Ano anterior' : 'Período anterior'}
                      className="h-7 w-7 rounded-md border border-slate-200 bg-white text-slate-600 hover:bg-slate-50 hover:text-slate-900 flex items-center justify-center transition-colors"
                    >
                      <ChevronLeft className="h-4 w-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        const anchor = coords.isMobile
                          ? new Date(refDate.getFullYear(), refDate.getMonth(), 1)
                          : new Date(refDate.getFullYear(), refDate.getMonth() - 1, 1);
                        setViewYear(anchor.getFullYear());
                        setViewMonth(anchor.getMonth());
                        setViewMode('days');
                      }}
                      className="h-7 px-2.5 rounded-md border border-slate-200 bg-white text-[11px] font-semibold text-slate-600 hover:bg-slate-50 hover:text-slate-900 transition-colors whitespace-nowrap"
                    >
                      Hoje
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        if (viewMode === 'days') handleShiftMonth(1);
                        else if (viewMode === 'months') setViewYear((y) => y + 1);
                        else setViewYear((y) => y + 12);
                      }}
                      aria-label={viewMode === 'days' ? 'Próximo mês' : viewMode === 'months' ? 'Próximo ano' : 'Próximo período'}
                      className="h-7 w-7 rounded-md border border-slate-200 bg-white text-slate-600 hover:bg-slate-50 hover:text-slate-900 flex items-center justify-center transition-colors"
                    >
                      <ChevronRight className="h-4 w-4" />
                    </button>
                  </div>
                </div>

                {/* Main Scrollable Calendar Area */}
                <div className="p-3 sm:p-4 overflow-y-auto flex-1 min-h-0">
                  {viewMode === 'days' && (
                    <div>
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                        <MonthGrid
                          year={viewYear}
                          monthIndex={viewMonth}
                          todayIso={todayIso}
                          rangeStart={draftStart}
                          rangeEnd={draftEnd}
                          hoverDate={isPickingEnd ? hoverDate : null}
                          onSelectDate={handleSelectDate}
                          onHoverDate={setHoverDate}
                          onSelectWeek={handleSelectWeek}
                          onClickMonthTitle={() => setViewMode('months')}
                        />
                        <div className="hidden md:block md:border-l md:border-slate-100 md:pl-6">
                          <MonthGrid
                            year={secondMonth.year}
                            monthIndex={secondMonth.month}
                            todayIso={todayIso}
                            rangeStart={draftStart}
                            rangeEnd={draftEnd}
                            hoverDate={isPickingEnd ? hoverDate : null}
                            onSelectDate={handleSelectDate}
                            onHoverDate={setHoverDate}
                            onSelectWeek={handleSelectWeek}
                            onClickMonthTitle={() => {
                              setViewYear(secondMonth.year);
                              setViewMonth(secondMonth.month);
                              setViewMode('months');
                            }}
                          />
                        </div>
                      </div>
                      <p className="hidden sm:block text-[11px] text-slate-400 mt-3 text-center">
                        Clique em duas datas para definir o intervalo ou em uma semana (ex.: <span className="font-mono text-slate-500">S52</span>) para selecionar Seg–Dom.
                      </p>
                    </div>
                  )}

                  {viewMode === 'months' && (
                    <div className="md:min-w-[560px]">
                      <div className="flex items-center justify-between gap-2 mb-3">
                        <button
                          type="button"
                          onClick={() => setViewMode('years')}
                          className="text-sm font-bold text-slate-900 hover:text-blue-700 px-2 py-1 rounded-md hover:bg-slate-100 transition-colors tabular-nums"
                        >
                          {viewYear}
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            setDraftStart(`${viewYear}-01-01`);
                            setDraftEnd(`${viewYear}-12-31`);
                            setDraftPreset('custom');
                            setDraftLabel(`Ano de ${viewYear}`);
                            setIsPickingEnd(false);
                          }}
                          className="text-xs font-semibold text-blue-700 hover:text-blue-800 px-2.5 py-1 rounded-md hover:bg-blue-50 transition-colors whitespace-nowrap"
                        >
                          Ano inteiro ({viewYear})
                        </button>
                      </div>
                      <div className="grid grid-cols-3 sm:grid-cols-4 gap-2">
                        {MONTHS_FULL.map((mName, idx) => {
                          const s = toIsoDate(startOfMonth(viewYear, idx));
                          const e = toIsoDate(endOfMonth(viewYear, idx));
                          const active = draftStart === s && draftEnd === e;
                          const isCurrentMonth =
                            viewYear === refDate.getFullYear() && idx === refDate.getMonth();
                          return (
                            <button
                              key={mName}
                              type="button"
                              onClick={() => handleSelectMonthTile(viewYear, idx)}
                              className={`h-11 sm:h-12 rounded-lg border text-xs font-semibold transition-colors capitalize ${
                                active
                                  ? 'bg-blue-700 text-white border-blue-700 shadow-2xs'
                                  : isCurrentMonth
                                  ? 'bg-blue-50/70 text-blue-800 border-blue-200 hover:bg-blue-100/70'
                                  : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50 hover:border-slate-300'
                              }`}
                            >
                              {mName}
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  )}

                  {viewMode === 'years' && (
                    <div className="md:min-w-[560px]">
                      <div className="flex items-center justify-between gap-2 mb-3">
                        <span className="text-sm font-bold text-slate-900 tabular-nums px-2">
                          {yearsWindowStart} – {yearsWindowStart + 11}
                        </span>
                        <span className="hidden sm:inline text-[11px] text-slate-400">
                          Clique em um ano para selecionar ou escolher o mês
                        </span>
                      </div>
                      <div className="grid grid-cols-3 sm:grid-cols-4 gap-2">
                        {Array.from({ length: 12 }, (_, i) => yearsWindowStart + i).map((yr) => {
                          const active = draftStart === `${yr}-01-01` && draftEnd === `${yr}-12-31`;
                          const isCurrYr = yr === refDate.getFullYear();
                          return (
                            <button
                              key={yr}
                              type="button"
                              onClick={() => handleSelectYearTile(yr)}
                              className={`h-11 sm:h-12 rounded-lg border text-xs font-semibold tabular-nums transition-colors ${
                                active
                                  ? 'bg-blue-700 text-white border-blue-700 shadow-2xs'
                                  : isCurrYr
                                  ? 'bg-blue-50/70 text-blue-800 border-blue-200 hover:bg-blue-100/70'
                                  : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50 hover:border-slate-300'
                              }`}
                            >
                              {yr}
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  )}
                </div>

                {/* Pinned Footer: Manual inputs + Duration + Actions */}
                <div className="px-3 sm:px-4 py-3 border-t border-slate-200 bg-slate-50/80 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 shrink-0">
                  <div className="space-y-1.5 sm:space-y-0 sm:flex sm:flex-wrap sm:items-center sm:gap-2">
                    <div className="grid grid-cols-2 gap-2 sm:flex sm:items-center sm:gap-2">
                      <div className="flex items-center gap-1.5 min-w-0">
                        <label className="text-[11px] font-medium text-slate-500 shrink-0">De</label>
                        <input
                          type="text"
                          inputMode="numeric"
                          placeholder="DD/MM/AAAA"
                          value={startInput}
                          onChange={(e) => handleManualInput('start', e.target.value)}
                          className="w-full sm:w-[104px] h-8 px-2 rounded-md border border-slate-200 bg-white text-xs font-mono tabular-nums text-slate-800 focus:outline-none focus:border-blue-600 focus:ring-2 focus:ring-blue-100 min-w-0"
                        />
                      </div>
                      <div className="flex items-center gap-1.5 min-w-0">
                        <label className="text-[11px] font-medium text-slate-500 shrink-0">Até</label>
                        <input
                          type="text"
                          inputMode="numeric"
                          placeholder="DD/MM/AAAA"
                          value={endInput}
                          onChange={(e) => handleManualInput('end', e.target.value)}
                          className="w-full sm:w-[104px] h-8 px-2 rounded-md border border-slate-200 bg-white text-xs font-mono tabular-nums text-slate-800 focus:outline-none focus:border-blue-600 focus:ring-2 focus:ring-blue-100 min-w-0"
                        />
                      </div>
                    </div>
                    {inputError ? (
                      <p className="text-[11px] font-medium text-rose-600">{inputError}</p>
                    ) : draftStart ? (
                      <p className="text-[11px] text-slate-500 tabular-nums">
                        {draftDurationDays} {draftDurationDays === 1 ? 'dia' : 'dias'}
                        {draftDurationDays >= 7 ? ` · ${draftWeeks} sem.` : ''}
                      </p>
                    ) : null}
                  </div>

                  <div className="grid grid-cols-2 sm:flex items-center justify-end gap-2 shrink-0">
                    <button
                      type="button"
                      onClick={() => setOpen(false)}
                      className="h-9 sm:h-8 px-3 rounded-lg border border-slate-200 bg-white text-xs font-medium text-slate-700 hover:bg-slate-50 transition-colors whitespace-nowrap"
                    >
                      Cancelar
                    </button>
                    <button
                      type="button"
                      onClick={handleApplyDraft}
                      disabled={!allowAll && !draftStart}
                      className="h-9 sm:h-8 px-3.5 rounded-lg bg-slate-900 hover:bg-slate-800 disabled:opacity-40 text-white text-xs font-semibold transition-colors whitespace-nowrap"
                    >
                      Aplicar período
                    </button>
                  </div>
                </div>
              </div>
            </div>
          </>,
          document.body
        )}
    </div>
  );
};
