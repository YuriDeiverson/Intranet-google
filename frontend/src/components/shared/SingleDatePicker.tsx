import React, { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { CalendarDays, ChevronDown, ChevronLeft, ChevronRight } from 'lucide-react';
import { getIsoWeekNumber, parseIsoDate, toIsoDate } from './PeriodFilter';

const MONTHS_FULL = [
  'janeiro', 'fevereiro', 'março', 'abril', 'maio', 'junho',
  'julho', 'agosto', 'setembro', 'outubro', 'novembro', 'dezembro',
];

const WEEKDAYS_SHORT = ['Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb', 'Dom'];

function pad2(n: number): string {
  return String(n).padStart(2, '0');
}

function capitalize(s: string): string {
  return s ? s.charAt(0).toUpperCase() + s.slice(1) : s;
}

function formatBrDate(iso: string): string {
  if (!iso || !/^\d{4}-\d{2}-\d{2}$/.test(iso.slice(0, 10))) return 'Selecionar data';
  const [y, m, d] = iso.slice(0, 10).split('-');
  return `${d}/${m}/${y}`;
}

interface SingleDatePickerProps {
  value: string; // YYYY-MM-DD
  onChange: (isoDate: string) => void;
  ariaLabel?: string;
  className?: string;
}

export const SingleDatePicker: React.FC<SingleDatePickerProps> = ({
  value,
  onChange,
  ariaLabel = 'Selecionar data',
  className = '',
}) => {
  const today = useMemo(() => {
    const n = new Date();
    return new Date(n.getFullYear(), n.getMonth(), n.getDate());
  }, []);
  const todayIso = useMemo(() => toIsoDate(today), [today]);

  const [open, setOpen] = useState(false);
  const [viewYear, setViewYear] = useState(() => (value ? parseIsoDate(value).getFullYear() : today.getFullYear()));
  const [viewMonth, setViewMonth] = useState(() => (value ? parseIsoDate(value).getMonth() : today.getMonth()));
  const triggerRef = useRef<HTMLButtonElement>(null);
  const popoverRef = useRef<HTMLDivElement>(null);
  const [coords, setCoords] = useState<{ top: number; left: number }>({ top: 0, left: 0 });

  useEffect(() => {
    if (!open) return;
    const base = value ? parseIsoDate(value) : today;
    setViewYear(base.getFullYear());
    setViewMonth(base.getMonth());
  }, [open, value, today]);

  const updatePosition = useCallback(() => {
    const btn = triggerRef.current;
    if (!btn) return;
    const rect = btn.getBoundingClientRect();
    const popW = popoverRef.current?.offsetWidth || 308;
    const popH = popoverRef.current?.offsetHeight || 330;
    const margin = 10;

    let left = rect.left;
    if (left + popW > window.innerWidth - margin) {
      left = window.innerWidth - popW - margin;
    }
    if (left < margin) left = margin;

    let top = rect.bottom + 6;
    if (top + popH > window.innerHeight - margin) {
      const above = rect.top - popH - 6;
      top = above >= margin ? above : Math.max(margin, window.innerHeight - popH - margin);
    }
    setCoords({ top, left });
  }, []);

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
  }, [open, updatePosition]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.stopPropagation();
        setOpen(false);
        triggerRef.current?.focus();
      }
    };
    const onDown = (e: MouseEvent) => {
      const t = e.target as Node;
      if (
        popoverRef.current &&
        !popoverRef.current.contains(t) &&
        triggerRef.current &&
        !triggerRef.current.contains(t)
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

  const weeks = useMemo(() => {
    const first = new Date(viewYear, viewMonth, 1);
    const last = new Date(viewYear, viewMonth + 1, 0);
    const day = first.getDay();
    const startOffset = day === 0 ? -6 : 1 - day;
    const cursor = new Date(viewYear, viewMonth, 1 + startOffset);
    const rows: Array<{
      weekNum: number;
      days: Array<{ iso: string; num: number; inMonth: boolean; isWeekend: boolean }>;
    }> = [];

    let cur = cursor;
    while (cur <= last || rows.length === 0) {
      const days: Array<{ iso: string; num: number; inMonth: boolean; isWeekend: boolean }> = [];
      const weekNum = getIsoWeekNumber(cur);
      for (let i = 0; i < 7; i++) {
        const d = new Date(cur.getFullYear(), cur.getMonth(), cur.getDate() + i);
        days.push({
          iso: toIsoDate(d),
          num: d.getDate(),
          inMonth: d.getMonth() === viewMonth,
          isWeekend: i >= 5,
        });
      }
      rows.push({ weekNum, days });
      cur = new Date(cur.getFullYear(), cur.getMonth(), cur.getDate() + 7);
    }
    return rows;
  }, [viewYear, viewMonth]);

  const shiftMonth = (delta: number) => {
    const next = new Date(viewYear, viewMonth + delta, 1);
    setViewYear(next.getFullYear());
    setViewMonth(next.getMonth());
  };

  return (
    <div className={`relative ${className}`}>
      <button
        ref={triggerRef}
        type="button"
        onClick={() => setOpen((o) => !o)}
        aria-label={ariaLabel}
        aria-expanded={open}
        aria-haspopup="dialog"
        className={`w-full h-9 px-2.5 rounded-lg border bg-white text-xs font-medium flex items-center justify-between gap-2 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600/40 ${
          open ? 'border-blue-600 ring-2 ring-blue-100' : 'border-slate-300 hover:border-slate-400'
        }`}
      >
        <span className="inline-flex items-center gap-2 min-w-0">
          <CalendarDays className={`h-3.5 w-3.5 shrink-0 ${value ? 'text-blue-700' : 'text-slate-400'}`} />
          <span className={`font-mono tabular-nums truncate ${value ? 'text-slate-900' : 'text-slate-400'}`}>
            {formatBrDate(value)}
          </span>
        </span>
        <ChevronDown className={`h-3.5 w-3.5 text-slate-400 shrink-0 transition-transform ${open ? 'rotate-180' : ''}`} />
      </button>

      {open &&
        createPortal(
          <div
            ref={popoverRef}
            role="dialog"
            aria-label={ariaLabel}
            style={{ top: `${coords.top}px`, left: `${coords.left}px` }}
            className="fixed z-[110] w-[304px] max-w-[calc(100vw-20px)] bg-white border border-slate-200 rounded-xl shadow-[0_20px_50px_-14px_rgba(15,23,42,0.28)] p-3 animate-popover-in"
          >
            <div className="flex items-center justify-between mb-2.5">
              <button
                type="button"
                onClick={() => shiftMonth(-1)}
                aria-label="Mês anterior"
                className="h-7 w-7 rounded-md border border-slate-200 text-slate-600 hover:bg-slate-50 flex items-center justify-center"
              >
                <ChevronLeft className="h-4 w-4" />
              </button>
              <span className="text-xs font-semibold text-slate-900">
                {capitalize(MONTHS_FULL[viewMonth])} {viewYear}
              </span>
              <button
                type="button"
                onClick={() => shiftMonth(1)}
                aria-label="Próximo mês"
                className="h-7 w-7 rounded-md border border-slate-200 text-slate-600 hover:bg-slate-50 flex items-center justify-center"
              >
                <ChevronRight className="h-4 w-4" />
              </button>
            </div>

            <div className="grid grid-cols-[30px_repeat(7,1fr)] items-center mb-1">
              <span className="text-[10px] text-slate-400 text-center">Sem</span>
              {WEEKDAYS_SHORT.map((wd, i) => (
                <span
                  key={wd}
                  className={`text-[10px] font-medium text-center py-0.5 ${i >= 5 ? 'text-slate-400' : 'text-slate-500'}`}
                >
                  {wd}
                </span>
              ))}
            </div>

            <div className="space-y-0.5">
              {weeks.map((week, wIdx) => (
                <div key={wIdx} className="grid grid-cols-[30px_repeat(7,1fr)] items-center">
                  <span className="text-[10px] font-mono tabular-nums text-slate-300 text-center">
                    S{pad2(week.weekNum)}
                  </span>
                  {week.days.map((d) => {
                    const isSelected = d.iso === value;
                    const isToday = d.iso === todayIso;
                    return (
                      <button
                        key={d.iso}
                        type="button"
                        onClick={() => {
                          onChange(d.iso);
                          setOpen(false);
                        }}
                        className={`relative h-8 w-8 mx-auto rounded-lg text-xs tabular-nums transition-colors flex items-center justify-center ${
                          isSelected
                            ? 'bg-blue-700 text-white font-semibold shadow-2xs'
                            : !d.inMonth
                            ? 'text-slate-300 hover:bg-slate-100 hover:text-slate-600'
                            : d.isWeekend
                            ? 'text-slate-500 hover:bg-slate-100'
                            : 'text-slate-800 font-medium hover:bg-slate-100'
                        }`}
                      >
                        {d.num}
                        {isToday && (
                          <span
                            aria-hidden="true"
                            className={`absolute bottom-1 left-1/2 -translate-x-1/2 h-1 w-1 rounded-full ${
                              isSelected ? 'bg-white' : 'bg-blue-600'
                            }`}
                          />
                        )}
                      </button>
                    );
                  })}
                </div>
              ))}
            </div>

            <div className="mt-2.5 pt-2 border-t border-slate-100 flex items-center justify-between">
              <button
                type="button"
                onClick={() => {
                  onChange(todayIso);
                  setOpen(false);
                }}
                className="text-[11px] font-semibold text-blue-700 hover:text-blue-800 px-1.5 py-0.5 rounded hover:bg-blue-50"
              >
                Hoje ({formatBrDate(todayIso)})
              </button>
              <button
                type="button"
                onClick={() => setOpen(false)}
                className="text-[11px] font-medium text-slate-500 hover:text-slate-800 px-1.5 py-0.5"
              >
                Fechar
              </button>
            </div>
          </div>,
          document.body
        )}
    </div>
  );
};
