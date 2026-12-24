// Presentation palette, independent from the corporate brand configuration.
const UNIT_ACCENTS = ['#1d4ed8', '#0f766e', '#7e22ce', '#b45309', '#be123c'];
export function getUnitAccent(unit: string): string {
  const index = Array.from(unit).reduce((total, char) => total + char.charCodeAt(0), 0);
  return UNIT_ACCENTS[index % UNIT_ACCENTS.length];
}
