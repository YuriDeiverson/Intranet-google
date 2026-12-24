import { Employee } from '../types/intranet';

type VacationSource = Pick<Employee, 'nextVacation' | 'vacationStart' | 'vacationEnd'>;

export interface VacationRange {
  start?: string; // YYYY-MM-DD
  end?: string; // YYYY-MM-DD
  days?: number;
}

export function parseVacation(emp: VacationSource): VacationRange {
  let start = emp.vacationStart;
  let end = emp.vacationEnd;
  let days: number | undefined;

  const m = emp.nextVacation?.match(/(\d{2})\/(\d{2})\/(\d{4})\s*[—-]\s*(\d+)\s*dias?/);
  if (m) {
    days = Number(m[4]);
    const iso = `${m[3]}-${m[2]}-${m[1]}`;
    if (!start) start = iso;
    if (!end && days) end = addDays(iso, days - 1);
  }

  if (start && end && !days) {
    const diff = Math.round(
      (new Date(`${end}T00:00:00`).getTime() - new Date(`${start}T00:00:00`).getTime()) / 86400000
    );
    days = diff + 1;
  }

  return { start, end, days };
}

export function hasVacation(emp: VacationSource): boolean {
  const v = parseVacation(emp);
  return Boolean(v.start || emp.nextVacation);
}

export function formatDateBR(iso?: string): string {
  if (!iso) return '—';
  const [y, m, d] = iso.split('-');
  return `${d}/${m}/${y}`;
}

export function formatVacationBR(emp: VacationSource): string {
  const v = parseVacation(emp);
  if (v.start && v.end) {
    const base = `${formatDateBR(v.start)} → ${formatDateBR(v.end)}`;
    return v.days ? `${base} · ${v.days} dias` : base;
  }
  return emp.nextVacation || '—';
}

export function formatVacationShort(emp: VacationSource): string {
  const v = parseVacation(emp);
  if (v.start && v.end) return `${formatDateBR(v.start)} → ${formatDateBR(v.end)}`;
  return emp.nextVacation || '—';
}

function addDays(iso: string, n: number): string {
  const d = new Date(`${iso}T00:00:00`);
  d.setDate(d.getDate() + n);
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}
