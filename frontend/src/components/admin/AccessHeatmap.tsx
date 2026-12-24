import React from 'react';
import { UnitPerformanceMetric } from '../../data/mockData';

const HOURS = ['08h', '10h', '12h', '14h', '16h', '18h'];
// Stable sample distribution for the presentation; no analytics API is called.
const DEMO_PROFILES = [[0.4, 0.9, 0.3, 0.7, 1, 0.2], [0.6, 1, 0.2, 0.8, 0.6, 0.3], [0.3, 0.6, 0.4, 1, 0.8, 0.4]];
const COLORS = ['#eff6ff', '#dbeafe', '#93c5fd', '#2563eb', '#1e3a8a'];

export function AccessHeatmap({ units }: { units: UnitPerformanceMetric[] }) {
  const rows = units.slice(0, 6).map((unit) => {
    const index = Number(unit.id.replace(/\D/g, '')) % DEMO_PROFILES.length;
    return { unit, counts: DEMO_PROFILES[index].map((weight) => Math.round(unit.headcount * weight)) };
  });
  const max = Math.max(1, ...rows.flatMap((row) => row.counts));
  return <section className="rounded-2xl border border-slate-200 bg-white p-5 min-w-0">
    <h2 className="font-display text-base font-semibold text-slate-900">Quando as unidades se conectam</h2>
    <p className="mt-1 text-xs text-slate-500">Distribuição ilustrativa de acessos em um dia · até 6 unidades do recorte selecionado.</p>
    <div className="mt-5 overflow-x-auto">
      <table className="w-full min-w-[460px] border-separate border-spacing-1.5 text-xs">
        <caption className="sr-only">Acessos por unidade e horário. Dados simulados para apresentação.</caption>
        <thead><tr><th scope="col" className="text-left px-2">Unidade</th>{HOURS.map((hour) => <th scope="col" key={hour} className="py-2 font-medium">{hour}</th>)}</tr></thead>
        <tbody>{rows.map(({ unit, counts }) => <tr key={unit.id}>
          <th scope="row" title={unit.unit} className="text-left font-medium text-slate-600 px-2 whitespace-nowrap">{unit.shortLabel}</th>
          {counts.map((count, index) => {
            const level = Math.min(4, Math.floor(count / max * 4));
            return <td key={HOURS[index]} title={`${unit.unit}: ${count} acessos às ${HOURS[index]}`} className="h-9 text-center rounded-md tabular-nums font-medium" style={{ backgroundColor: COLORS[level], color: level > 2 ? '#ffffff' : '#1e3a8a' }}>{count}</td>;
          })}
        </tr>)}</tbody>
      </table>
    </div>
    <div className="mt-3 flex justify-end items-center gap-2 text-xs text-slate-500"><span>Menor atividade</span>{COLORS.map((color) => <span key={color} aria-hidden="true" className="h-3 w-3 rounded-sm" style={{ backgroundColor: color }} />)}<span>Maior atividade</span></div>
  </section>;
}
