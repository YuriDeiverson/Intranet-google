import { HolidayItem, HolidayScope, OperationMode } from '../types/intranet';

export const HOLIDAY_STATES = ['AL', 'PB', 'RN', 'PE', 'AM'] as const;

export const HOLIDAY_CITIES: Record<string, string[]> = {
  AL: ['Maceió', 'Arapiraca'],
  PB: ['Campina Grande', 'João Pessoa'],
  RN: ['Parnamirim', 'Mossoró'],
  PE: ['Petrolina'],
  AM: ['Manaus'],
};

export const ALL_HOLIDAY_CITIES = Object.values(HOLIDAY_CITIES).flat();

export const SCOPE_LABELS: Record<HolidayScope, string> = {
  nacional: 'Feriado nacional',
  estadual: 'Feriado estadual',
  municipal: 'Feriado municipal',
  facultativo: 'Ponto facultativo',
};

export const SCOPE_SHORT_LABELS: Record<HolidayScope, string> = {
  nacional: 'Nacional',
  estadual: 'Estadual',
  municipal: 'Municipal',
  facultativo: 'Facultativo',
};

export const OPERATION_LABELS: Record<OperationMode, string> = {
  fechado: 'Loja fechada',
  horario_especial: 'Horário especial',
  normal: 'Expediente normal',
};

export const MONTH_NAMES_PT = [
  'Janeiro',
  'Fevereiro',
  'Março',
  'Abril',
  'Maio',
  'Junho',
  'Julho',
  'Agosto',
  'Setembro',
  'Outubro',
  'Novembro',
  'Dezembro',
];

/** Extracts city and UF from unit labels like "Nissan JRCA — Maceió (AL)". */
export function parseUnitLocation(unitName: string): { city: string; state: string } {
  const match = unitName.match(/—\s*([^(]+?)\s*\(([A-Z]{2})\)/);
  if (match) {
    return { city: match[1].trim(), state: match[2].trim() };
  }
  return { city: '', state: '' };
}

/** Checks whether a holiday applies to a specific unit name. */
export function holidayAppliesToUnit(holiday: HolidayItem, unitName: string): boolean {
  if (holiday.affectedUnits.length > 0) {
    return holiday.affectedUnits.includes(unitName);
  }
  const { city, state } = parseUnitLocation(unitName);
  if (holiday.scope === 'nacional') return true;
  if (holiday.states.length === 0 && holiday.cities.length === 0) return true;
  if (holiday.cities.length > 0) {
    return holiday.cities.includes(city);
  }
  if (holiday.states.length > 0) {
    return holiday.states.includes(state);
  }
  return true;
}

/** Checks whether a holiday matches a selected state filter. */
export function holidayAppliesToState(holiday: HolidayItem, state: string): boolean {
  if (holiday.scope === 'nacional') return true;
  if (holiday.states.length === 0 && holiday.cities.length === 0 && holiday.affectedUnits.length === 0) {
    return true;
  }
  if (holiday.states.includes(state)) return true;
  if (holiday.affectedUnits.some((u) => parseUnitLocation(u).state === state)) return true;
  return false;
}

/** Human-readable coverage label for DP notes and calendar cards. */
export function formatHolidayCoverage(holiday: HolidayItem): string {
  if (holiday.affectedUnits.length > 0) {
    return holiday.affectedUnits.length === 1
      ? holiday.affectedUnits[0]
      : `${holiday.affectedUnits.length} unidades selecionadas`;
  }
  if (holiday.cities.length > 0) {
    const suffix = holiday.states.length === 1 ? ` (${holiday.states[0]})` : '';
    return `${holiday.cities.join(', ')}${suffix}`;
  }
  if (holiday.states.length > 0) {
    return `Estados: ${holiday.states.join(', ')}`;
  }
  return 'Todas as unidades';
}

export function formatOperationSummary(holiday: HolidayItem): string {
  if (holiday.operationMode === 'horario_especial') {
    return holiday.specialHours
      ? `Horário especial: ${holiday.specialHours}`
      : 'Horário especial';
  }
  return OPERATION_LABELS[holiday.operationMode];
}

export function getCalendarDayTone(holiday: HolidayItem): string {
  if (holiday.operationMode === 'fechado') {
    return holiday.scope === 'facultativo' ? 'bg-amber-700 text-white' : 'bg-rose-700 text-white';
  }
  if (holiday.operationMode === 'horario_especial') {
    return 'bg-amber-600 text-white';
  }
  return 'bg-slate-600 text-white';
}
