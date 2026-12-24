import React, { useEffect, useRef, useState } from 'react';
import { ArrowRight, FileText, Search, Users } from 'lucide-react';
import { useIntranet } from '../../context/IntranetContext';
import { CorporateDocument, PortalPage } from '../../types/intranet';
import { isAudienceVisibleToUser } from '../../utils/audience';
import { Modal } from './Modal';
import { EmptySearch } from './EmptyState';

const OPEN_EVENT = 'jrca:open-search';
const PAGES: [PortalPage, string][] = [
  ['inicio', 'Início'], ['mural', 'Mural de Comunicação'], ['social', 'Rede Social'],
  ['documentos', 'Documentos'], ['agenda', 'Agenda'], ['colaboradores', 'Colaboradores'],
  ['campanhas', 'Campanhas e Enquetes'], ['sistemas', 'Central de Sistemas'], ['mensagens', 'Mensagens'],
];
const normalize = (value: string) => value.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();

export function CommandPaletteButton() {
  return <button type="button" aria-label="Abrir busca rápida" onClick={() => window.dispatchEvent(new Event(OPEN_EVENT))}
    className="inline-flex min-h-11 items-center gap-2 rounded-xl border border-slate-200 bg-white px-3 text-sm text-slate-600 hover:bg-slate-50">
    <Search className="h-4 w-4" /><span className="hidden xl:inline">Busca rápida</span><kbd className="hidden lg:inline text-xs text-slate-500">Ctrl K</kbd>
  </button>;
}

export function CommandPalette() {
  const { isAuthenticated, workspace, employees, documents, currentUser, canAccessAdmin, canAccessManagerArea,
    setWorkspace, setPortalPage, setAdminPage, openEmployeeProfile, closeOnboardingTour } = useIntranet();
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState('');
  const [active, setActive] = useState(0);
  const [preview, setPreview] = useState<CorporateDocument | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const close = () => setOpen(false);
  useEffect(() => {
    if (!isAuthenticated) { setOpen(false); return; }
    const show = () => { closeOnboardingTour(); setQuery(''); setActive(0); setPreview(null); setOpen(true); };
    const key = (event: KeyboardEvent) => {
      if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'k') {
        event.preventDefault(); show();
      }
    };
    window.addEventListener(OPEN_EVENT, show);
    window.addEventListener('keydown', key);
    return () => { window.removeEventListener(OPEN_EVENT, show); window.removeEventListener('keydown', key); };
  }, [isAuthenticated, closeOnboardingTour]);
  const navigate = (page: PortalPage) => {
    close();
    if (workspace !== 'portal') setWorkspace('portal');
    setPortalPage(page);
    window.scrollTo({ top: 0, behavior: 'instant' });
  };
  const term = normalize(query.trim());
  const matches = (value: string) => normalize(value).includes(term);
  const pages = [...PAGES, ...(canAccessManagerArea ? [['gestor', 'Área do Gestor'] as [PortalPage, string]] : [])];
  const results = [
    ...pages.filter(([, name]) => matches(name)).map(([id, name]) => ({ id: `page-${id}`, title: name, subtitle: 'Página do portal', icon: ArrowRight, run: () => navigate(id) })),
    ...(canAccessAdmin && matches('Dashboard Administração') ? [{ id: 'admin', title: 'Dashboard administrativo', subtitle: 'Indicadores e gestão', icon: ArrowRight, run: () => { close(); if (workspace !== 'admin') setWorkspace('admin'); setAdminPage('dashboard'); window.scrollTo({ top: 0, behavior: 'instant' }); } }] : []),
    ...(term ? employees.filter((employee) => employee.active && matches(`${employee.name} ${employee.unit} ${employee.role}`)).slice(0, 5).map((employee) => ({ id: employee.id, title: employee.name, subtitle: employee.unit, icon: Users, run: () => { close(); openEmployeeProfile(employee.id); } })) : []),
    ...(term ? documents.filter((document) => isAudienceVisibleToUser(document.audience, currentUser, canAccessAdmin) && matches(`${document.title} ${document.category}`)).slice(0, 5).map((document) => ({ id: document.id, title: document.title, subtitle: `Documento · ${document.category}`, icon: FileText, run: () => setPreview(document) })) : []),
  ];
  const selected = Math.min(active, Math.max(0, results.length - 1));
  useEffect(() => {
    if (!open) return;
    if (preview) document.getElementById('command-back')?.focus();
    else inputRef.current?.focus();
  }, [preview, open]);
  useEffect(() => {
    if (open) document.getElementById(`command-result-${selected}`)?.scrollIntoView({ block: 'nearest' });
  }, [selected, open]);

  return <Modal open={open} onClose={close} title={preview ? preview.title : 'Encontre seu próximo destino'} subtitle={preview ? `${preview.format} · ${preview.size} · Versão ${preview.version}` : 'Páginas, pessoas e documentos em um só lugar.'}>
    {preview ? <div className="space-y-5">
      <p className="text-sm leading-relaxed text-slate-600">{preview.description}</p>
      <div className="flex flex-wrap gap-3">
        <button id="command-back" type="button" onClick={() => setPreview(null)} className="min-h-11 rounded-xl border border-slate-200 px-4 text-sm">Voltar à busca</button>
        <button type="button" onClick={() => navigate('documentos')} className="min-h-11 rounded-xl bg-slate-900 px-4 text-sm text-white">Abrir biblioteca</button>
      </div>
    </div> : <>
      <label htmlFor="command-query" className="sr-only">Buscar páginas, pessoas e documentos</label>
      <input ref={inputRef} data-autofocus id="command-query" role="combobox" aria-expanded="true" aria-autocomplete="list" aria-controls="command-results"
        aria-activedescendant={results.length ? `command-result-${selected}` : undefined}
        value={query} onChange={(event) => { setQuery(event.target.value); setActive(0); }}
        onKeyDown={(event) => {
          if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
            event.preventDefault(); setActive((selected + (event.key === 'ArrowDown' ? 1 : -1) + results.length) % Math.max(1, results.length));
          } else if (event.key === 'Enter' && results[selected]) { event.preventDefault(); results[selected].run(); }
        }}
        placeholder="Busque por nome, página ou documento…" className="w-full h-12 rounded-xl border border-slate-200 bg-slate-50 px-4 text-base" />
      <div id="command-results" role="listbox" aria-label="Resultados da busca" className="mt-3 max-h-[45dvh] overflow-y-auto space-y-1">
        {results.map((result, index) => <button type="button" role="option" aria-selected={selected === index} id={`command-result-${index}`} key={result.id}
          onClick={result.run} onFocus={() => setActive(index)}
          className={`w-full flex items-center gap-3 rounded-xl p-3 text-left ${selected === index ? 'bg-blue-50 text-blue-900' : 'text-slate-700 hover:bg-slate-50'}`}>
          <result.icon aria-hidden="true" className="h-4 w-4 shrink-0" /><span className="min-w-0"><span className="block text-sm font-semibold truncate">{result.title}</span><span className="block text-xs text-slate-500 truncate">{result.subtitle}</span></span>
        </button>)}
      </div>
      {!results.length && <EmptySearch query={query} onClear={() => { setQuery(''); inputRef.current?.focus(); }} />}
      <p className="mt-4 text-xs text-slate-500">↑ ↓ navegar · Enter abrir · Esc fechar</p>
    </>}
  </Modal>;
}
