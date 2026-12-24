import { AudienceSegmentation, Employee } from '../types/intranet';

export const DEFAULT_AUDIENCE: AudienceSegmentation = {
  scope: 'all',
  units: [],
  departments: [],
  roles: [],
  shifts: [],
  employeeIds: [],
};

export function isAudienceVisibleToUser(
  audience: AudienceSegmentation | undefined,
  user: Employee,
  bypassForAdmin = false
): boolean {
  if (bypassForAdmin) return true;
  if (!audience || audience.scope === 'all') return true;

  const hasUnits = audience.units && audience.units.length > 0;
  const hasDepts = audience.departments && audience.departments.length > 0;
  const hasRoles = audience.roles && audience.roles.length > 0;
  const hasShifts = audience.shifts && audience.shifts.length > 0;
  const hasEmployees = audience.employeeIds && audience.employeeIds.length > 0;

  // If custom scope has no filter selected, treat as company-wide fallback
  if (!hasUnits && !hasDepts && !hasRoles && !hasShifts && !hasEmployees) {
    return true;
  }

  // Individual employee targeting matches directly
  if (hasEmployees && audience.employeeIds!.includes(user.id)) {
    return true;
  }

  const groupFiltersDefined = hasUnits || hasDepts || hasRoles || hasShifts;
  if (!groupFiltersDefined) {
    return false;
  }

  if (hasUnits && !audience.units.includes(user.unit)) return false;
  if (hasDepts && !audience.departments.includes(user.department)) return false;
  if (hasRoles && !audience.roles.includes(user.role)) return false;
  if (hasShifts && !audience.shifts.includes(user.shift)) return false;

  return true;
}

export function formatAudienceSummary(
  audience: AudienceSegmentation | undefined,
  employees: Employee[]
): string {
  if (!audience || audience.scope === 'all') return 'Toda a empresa';

  const parts: string[] = [];
  if (audience.employeeIds && audience.employeeIds.length > 0) {
    if (audience.employeeIds.length === 1) {
      const emp = employees.find((e) => e.id === audience.employeeIds![0]);
      parts.push(emp ? `Colaborador: ${emp.name}` : '1 colaborador específico');
    } else {
      parts.push(`${audience.employeeIds.length} colaboradores`);
    }
  }
  if (audience.units.length > 0) {
    parts.push(
      audience.units.length === 1
        ? `Loja: ${audience.units[0].split(' — ')[0]}`
        : `${audience.units.length} lojas`
    );
  }
  if (audience.departments.length > 0) {
    parts.push(
      audience.departments.length === 1
        ? `Setor: ${audience.departments[0]}`
        : `${audience.departments.length} setores`
    );
  }
  if (audience.shifts.length > 0) {
    parts.push(`Turno: ${audience.shifts.join(', ')}`);
  }
  if (audience.roles.length > 0) {
    parts.push(`${audience.roles.length} cargo(s)`);
  }

  return parts.length > 0 ? parts.join(' · ') : 'Toda a empresa';
}
