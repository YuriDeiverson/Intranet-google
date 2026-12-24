import React, { useMemo, useState } from 'react';
import {
  Bell,
  Building2,
  CalendarClock,
  Download,
  Edit3,
  History,
  Layers,
  Play,
  Plus,
  Search,
  Sliders,
  Sparkles,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import { useIntranet } from '../../context/IntranetContext';
import { PaginationBar } from '../shared/PaginationBar';
import { Modal } from '../shared/Modal';
import { AutoCelebrateConfig, StoreMetadata } from '../../types/intranet';
import { SafeImage } from '../shared/SafeImage';

type SettingsTab =
  | 'unidades'
  | 'estrutura'
  | 'modulos'
  | 'automacao'
  | 'integracoes';

interface ToggleRowProps {
  title: string;
  desc: string;
  checked: boolean;
  accentColor: string;
  onToggle: () => void;
}

const ToggleRow: React.FC<ToggleRowProps> = ({ title, desc, checked, accentColor, onToggle }) => (
  <div className="py-3.5 first:pt-0 last:pb-0 flex items-center justify-between gap-4">
    <div className="min-w-0">
      <p className="text-sm font-medium text-slate-900">{title}</p>
      <p className="text-xs text-slate-500 mt-0.5">{desc}</p>
    </div>
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      onClick={onToggle}
      className={`relative h-6 w-11 rounded-full transition-colors shrink-0 ${
        checked ? '' : 'bg-slate-200'
      }`}
      style={checked ? { backgroundColor: accentColor } : undefined}
    >
      <span
        className={`block h-4 w-4 rounded-full bg-white shadow transition-transform ${
          checked ? 'translate-x-6' : 'translate-x-1'
        }`}
      />
    </button>
  </div>
);

export const AdminSettings: React.FC = () => {
  const {
    portalConfig,
    employees,
    publications,
    updatePortalConfig,
    runAutomatedCelebrations,
    pushToast,
  } = useIntranet();

  const [tab, setTab] = useState<SettingsTab>('unidades');
  const defaultAuto: AutoCelebrateConfig = portalConfig.autoCelebrate || {
    enabled: true,
    autoBirthday: true,
    autoTenure: true,
    autoWelcome: true,
    accountId: 'emp-gente-gestao',
    birthdayTemplateImage: '',
    birthdayTemplateText:
      'Hoje é dia de celebrar a vida de @{nome}! Parabéns e muitas conquistas na unidade {unidade}! #AniversarianteDoDia',
    tenureTemplateImage: '',
    tenureTemplateText:
      'Parabéns, @{nome}, pelos seus {anos} de história no Grupo JRCA! #TempoDeCasa',
    welcomeTemplateImage: '',
    welcomeTemplateText:
      'Seja bem-vindo(a), @{nome}, ao time de {departamento} na unidade {unidade}! #BoasVindas',
  };
  const [autoForm, setAutoForm] = useState<AutoCelebrateConfig>(defaultAuto);

  const handleTemplateUpload = (
    field: 'birthdayTemplateImage' | 'tenureTemplateImage' | 'welcomeTemplateImage',
    file?: File
  ) => {
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setAutoForm((prev) => ({ ...prev, [field]: reader.result as string }));
      }
    };
    reader.readAsDataURL(file);
  };

  // Units (23 stores) state
  const [newUnit, setNewUnit] = useState('');
  const [unitSearch, setUnitSearch] = useState('');
  const [unitPage, setUnitPage] = useState(1);
  const [unitPageSize, setUnitPageSize] = useState(10);
  const [editingUnit, setEditingUnit] = useState<string | null>(null);
  const [unitMetaForm, setUnitMetaForm] = useState<StoreMetadata>({
    phone: '',
    hours: 'Seg–Sex 08h–18h · Sáb 08h–13h',
    address: '',
    manager: '',
  });

  // Departments
  const [newDept, setNewDept] = useState('');

  // Integrations local state
  const [holidayHours, setHolidayHours] = useState(portalConfig.holidayAlertHoursBefore ?? 48);
  const [docReminderDays, setDocReminderDays] = useState(
    portalConfig.mandatoryDocReminderDays ?? 3
  );

  const employeeCountsByUnit = useMemo(() => {
    const counts: Record<string, number> = {};
    employees.forEach((e) => {
      if (e.active) counts[e.unit] = (counts[e.unit] || 0) + 1;
    });
    return counts;
  }, [employees]);

  const filteredUnits = useMemo(() => {
    const q = unitSearch.trim().toLowerCase();
    if (!q) return portalConfig.units;
    return portalConfig.units.filter((u) => {
      const meta = portalConfig.storeMetadata?.[u];
      return (
        u.toLowerCase().includes(q) ||
        meta?.manager?.toLowerCase().includes(q) ||
        meta?.address?.toLowerCase().includes(q)
      );
    });
  }, [portalConfig.units, portalConfig.storeMetadata, unitSearch]);

  const unitTotalPages = Math.max(1, Math.ceil(filteredUnits.length / unitPageSize));
  const safeUnitPage = Math.min(unitPage, unitTotalPages);
  const pagedUnits = filteredUnits.slice(
    (safeUnitPage - 1) * unitPageSize,
    safeUnitPage * unitPageSize
  );

  const addUnit = () => {
    const trimmed = newUnit.trim();
    if (!trimmed || portalConfig.units.includes(trimmed)) return;
    updatePortalConfig({ units: [...portalConfig.units, trimmed] });
    setNewUnit('');
  };

  const openUnitMeta = (unit: string) => {
    const existing = portalConfig.storeMetadata?.[unit];
    setUnitMetaForm({
      phone: existing?.phone || '',
      hours: existing?.hours || 'Seg–Sex 08h–18h · Sáb 08h–13h',
      address: existing?.address || '',
      manager: existing?.manager || '',
    });
    setEditingUnit(unit);
  };

  const saveUnitMeta = () => {
    if (!editingUnit) return;
    updatePortalConfig({
      storeMetadata: {
        ...(portalConfig.storeMetadata || {}),
        [editingUnit]: unitMetaForm,
      },
    });
    setEditingUnit(null);
  };

  const addDept = () => {
    const trimmed = newDept.trim();
    if (!trimmed || portalConfig.departments.includes(trimmed)) return;
    updatePortalConfig({ departments: [...portalConfig.departments, trimmed] });
    setNewDept('');
  };

  const exportConfigJson = () => {
    const blob = new Blob([JSON.stringify(portalConfig, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `jrca-hub-config-2026-12-22.json`;
    a.click();
    URL.revokeObjectURL(url);
    pushToast('Configurações exportadas', 'Arquivo JSON de backup gerado com sucesso.');
  };

  const tabs: { id: SettingsTab; label: string; icon: React.ComponentType<{ className?: string }> }[] = [
    { id: 'unidades', label: `Unidades e lojas (${portalConfig.units.length})`, icon: Building2 },
    { id: 'estrutura', label: 'Setores e departamentos', icon: Layers },
    { id: 'modulos', label: 'Módulos e experiência', icon: Sliders },
    { id: 'automacao', label: 'Automação (Gente e Gestão)', icon: Sparkles },
    { id: 'integracoes', label: 'Notificações', icon: Bell },
  ];

  const modules = portalConfig.modules || {
    social: true,
    campaigns: true,
    rooms: true,
    messages: true,
    birthdays: true,
    systems: true,
  };

  return (
    <div className="w-full space-y-6">
      {/* Header */}
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-bold text-slate-900 tracking-tight">
            Configurações gerais do portal
          </h1>
          <p className="text-sm text-slate-600 mt-1">
            Administração da rede de {portalConfig.units.length} lojas, setores, módulos, automação e integrações.
          </p>
        </div>
        <button
          type="button"
          onClick={exportConfigJson}
          className="inline-flex items-center gap-2 px-4 py-2 rounded-lg border border-slate-300 bg-white text-xs font-semibold text-slate-800 hover:bg-slate-50 transition-colors self-start lg:self-auto whitespace-nowrap"
        >
          <Download className="h-3.5 w-3.5 text-blue-700" />
          <span>Exportar backup JSON</span>
        </button>
      </div>

      {/* Horizontal Enterprise Navigation Tabs */}
      <div className="bg-white border border-slate-200 rounded-xl p-1.5 flex items-center gap-1 overflow-x-auto">
        {tabs.map((t) => {
          const Icon = t.icon;
          const active = tab === t.id;
          return (
            <button
              key={t.id}
              type="button"
              onClick={() => setTab(t.id)}
              className={`inline-flex items-center gap-2 px-3.5 py-2 rounded-lg text-xs font-semibold whitespace-nowrap shrink-0 transition-all ${
                active
                  ? 'bg-slate-950 text-white shadow-xs'
                  : 'text-slate-600 hover:bg-slate-100 hover:text-slate-950'
              }`}
            >
              <Icon className={`h-3.5 w-3.5 ${active ? 'text-red-400' : 'text-slate-400'}`} />
              <span>{t.label}</span>
            </button>
          );
        })}
      </div>

      {/* TAB: Unidades e Lojas (23 stores with pagination & metadata) */}
      {tab === 'unidades' && (
        <section className="bg-white border border-slate-200 rounded-xl p-6 space-y-5">
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 border-b border-slate-100 pb-4">
            <div>
              <h2 className="font-display text-base font-semibold text-slate-900">
                Rede de unidades e lojas ({portalConfig.units.length})
              </h2>
              <p className="text-xs text-slate-500 mt-0.5">
                Use o padrão &quot;Marca — Cidade (UF)&quot; para vinculação automática de feriados estaduais e municipais.
              </p>
            </div>
            <div className="flex flex-col sm:flex-row gap-2">
              <div className="relative">
                <Search className="h-3.5 w-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type="search"
                  value={unitSearch}
                  onChange={(e) => {
                    setUnitSearch(e.target.value);
                    setUnitPage(1);
                  }}
                  placeholder="Filtrar loja, gestor ou endereço..."
                  className="h-9 pl-8 pr-3 rounded-lg border border-slate-200 text-xs w-full sm:w-64 focus:outline-none focus:border-blue-600"
                />
              </div>
              <div className="flex gap-2">
                <input
                  type="text"
                  value={newUnit}
                  onChange={(e) => setNewUnit(e.target.value)}
                  placeholder="Ex.: BYD JRCA — Caruaru (PE)"
                  className="h-9 px-3 rounded-lg border border-slate-300 text-xs w-full sm:w-56 focus:outline-none focus:border-blue-600"
                />
                <button
                  type="button"
                  onClick={addUnit}
                  className="h-9 px-3.5 rounded-lg bg-slate-950 text-white text-xs font-semibold inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 hover:bg-slate-800"
                >
                  <Plus className="h-3.5 w-3.5" />
                  <span>Adicionar</span>
                </button>
              </div>
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50 text-xs font-medium text-slate-500">
                  <th className="py-3 px-4">Unidade / Loja</th>
                  <th className="py-3 px-4">Gestor responsável</th>
                  <th className="py-3 px-4">Horário de funcionamento</th>
                  <th className="py-3 px-4">Telefone</th>
                  <th className="py-3 px-4 text-right">Colaboradores</th>
                  <th className="py-3 px-4 text-right">Ações</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-xs">
                {pagedUnits.map((unit) => {
                  const meta = portalConfig.storeMetadata?.[unit];
                  const headcount = employeeCountsByUnit[unit] || 0;
                  return (
                    <tr key={unit} className="hover:bg-blue-50/40 transition-colors">
                      <td className="py-3 px-4">
                        <p className="font-semibold text-slate-900">{unit}</p>
                        {meta?.address && (
                          <p className="text-[11px] text-slate-500 mt-0.5">{meta.address}</p>
                        )}
                      </td>
                      <td className="py-3 px-4 text-slate-700 whitespace-nowrap">
                        {meta?.manager || <span className="text-slate-400">Não informado</span>}
                      </td>
                      <td className="py-3 px-4 text-slate-600 whitespace-nowrap">
                        {meta?.hours || 'Seg–Sex 08h–18h'}
                      </td>
                      <td className="py-3 px-4 font-mono tabular-nums text-slate-600 whitespace-nowrap">
                        {meta?.phone || '—'}
                      </td>
                      <td className="py-3 px-4 text-right font-mono font-semibold text-slate-900 tabular-nums">
                        {headcount}
                      </td>
                      <td className="py-3 px-4 text-right whitespace-nowrap">
                        <button
                          type="button"
                          onClick={() => openUnitMeta(unit)}
                          title="Editar dados da loja"
                          className="p-1.5 rounded text-slate-500 hover:text-blue-700 hover:bg-blue-50"
                        >
                          <Edit3 className="h-3.5 w-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            updatePortalConfig({
                              units: portalConfig.units.filter((x) => x !== unit),
                            })
                          }
                          title="Remover loja"
                          className="p-1.5 rounded text-slate-400 hover:text-red-700 hover:bg-red-50"
                        >
                          <X className="h-3.5 w-3.5" />
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          <PaginationBar
            currentPage={safeUnitPage}
            totalItems={filteredUnits.length}
            pageSize={unitPageSize}
            onPageChange={setUnitPage}
            onPageSizeChange={setUnitPageSize}
            pageSizeOptions={[10, 15, 25]}
            itemLabel="lojas"
          />
        </section>
      )}

      {/* TAB: Departamentos */}
      {tab === 'estrutura' && (
        <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
          {/* Departamentos */}
          <section className="xl:col-span-12 bg-white border border-slate-200 rounded-xl p-6 space-y-4">
            <div className="border-b border-slate-100 pb-3">
              <h2 className="font-display text-base font-semibold text-slate-900">
                Departamentos e setores ({portalConfig.departments.length})
              </h2>
              <p className="text-xs text-slate-500 mt-0.5">
                Utilizados no diretório, organograma e segmentação de documentos e avisos.
              </p>
            </div>
            <div className="flex gap-2">
              <input
                type="text"
                value={newDept}
                onChange={(e) => setNewDept(e.target.value)}
                placeholder="Novo departamento..."
                className="flex-1 h-9 px-3 rounded-lg border border-slate-300 text-xs focus:outline-none focus:border-blue-600"
              />
              <button
                type="button"
                onClick={addDept}
                className="h-9 px-3.5 rounded-lg bg-slate-950 text-white text-xs font-semibold inline-flex items-center gap-1"
              >
                <Plus className="h-3.5 w-3.5" />
                <span>Adicionar</span>
              </button>
            </div>
            <div className="divide-y divide-slate-100 text-sm">
              {portalConfig.departments.map((d) => {
                const count = employees.filter((e) => e.active && e.department === d).length;
                return (
                  <div key={d} className="py-2.5 flex items-center justify-between gap-2">
                    <span className="font-medium text-slate-800">{d}</span>
                    <div className="flex items-center gap-3 shrink-0">
                      <span className="text-xs font-mono text-slate-500 tabular-nums">
                        {count} pessoas
                      </span>
                      <button
                        type="button"
                        onClick={() =>
                          updatePortalConfig({
                            departments: portalConfig.departments.filter((x) => x !== d),
                          })
                        }
                        className="text-slate-400 hover:text-red-600"
                        aria-label={`Remover ${d}`}
                      >
                        <X className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </section>

        </div>
      )}

      {/* TAB: Módulos e Experiência */}
      {tab === 'modulos' && (
        <div className="grid grid-cols-1 xl:grid-cols-2 gap-6">
          <section className="bg-white border border-slate-200 rounded-xl p-6 space-y-4">
            <div className="border-b border-slate-100 pb-3">
              <h2 className="font-display text-base font-semibold text-slate-900">
                Módulos visíveis no portal
              </h2>
              <p className="text-xs text-slate-500 mt-0.5">
                Habilite ou pause recursos para toda a rede sem perder o histórico salvo.
              </p>
            </div>
            <div className="divide-y divide-slate-100">
              {[
                { key: 'social' as const, title: 'Rede Social Corporativa', desc: 'Feed interativo, fotos, comentários, #hashtags e concursos.' },
                { key: 'campaigns' as const, title: 'Campanhas, Enquetes e Sorteios', desc: 'Pesquisas de clima, votações rápidas e sorteios como o de Carnaval.' },
                { key: 'rooms' as const, title: 'Agenda e Reserva de Salas', desc: 'Calendário unificado de feriados das 22 lojas e salas de reunião.' },
                { key: 'messages' as const, title: 'Mensagens Internas', desc: 'Chat direto entre colaboradores de diferentes unidades.' },
                { key: 'birthdays' as const, title: 'Aniversariantes e Tempo de Casa', desc: 'Celebrar marcos e aniversários na página inicial.' },
                { key: 'systems' as const, title: 'Central de Sistemas', desc: 'Atalhos para ERP, ponto eletrônico, CRM e portais externos.' },
              ].map((m) => (
                <ToggleRow
                  key={m.key}
                  title={m.title}
                  desc={m.desc}
                  checked={modules[m.key]}
                  accentColor={portalConfig.accentColor}
                  onToggle={() =>
                    updatePortalConfig({
                      modules: { ...modules, [m.key]: !modules[m.key] },
                    })
                  }
                />
              ))}
            </div>
          </section>

          <section className="bg-white border border-slate-200 rounded-xl p-6 space-y-4">
            <div className="border-b border-slate-100 pb-3">
              <h2 className="font-display text-base font-semibold text-slate-900">
                Interação social e governança de conteúdo
              </h2>
              <p className="text-xs text-slate-500 mt-0.5">
                Regras aplicadas ao comportamento dos colaboradores e do time do DP.
              </p>
            </div>
            <div className="divide-y divide-slate-100">
              <ToggleRow
                title="Permitir postagens livres na Rede Social"
                desc="Colaboradores podem publicar reconhecimentos, conquistas e fotos."
                checked={portalConfig.allowEmployeeSocialPosts}
                accentColor={portalConfig.accentColor}
                onToggle={() =>
                  updatePortalConfig({
                    allowEmployeeSocialPosts: !portalConfig.allowEmployeeSocialPosts,
                  })
                }
              />
              <ToggleRow
                title="Ativar marcações com @menção"
                desc="Exibe autocompletar com os 600 colaboradores ao digitar @ no feed ou comentários."
                checked={portalConfig.allowFeedMentions ?? true}
                accentColor={portalConfig.accentColor}
                onToggle={() =>
                  updatePortalConfig({
                    allowFeedMentions: !(portalConfig.allowFeedMentions ?? true),
                  })
                }
              />
              <ToggleRow
                title="Permitir enquetes anônimas"
                desc="Oculta a autoria dos votos em pesquisas de clima organizacional."
                checked={portalConfig.allowAnonymousPolls ?? true}
                accentColor={portalConfig.accentColor}
                onToggle={() =>
                  updatePortalConfig({
                    allowAnonymousPolls: !(portalConfig.allowAnonymousPolls ?? true),
                  })
                }
              />
              <ToggleRow
                title="Exigir aval do Gestor do DP em itens críticos"
                desc="Comunicados urgentes, leitura obrigatória e banners passam pela fila de aprovação."
                checked={portalConfig.requireApprovalForPosts}
                accentColor={portalConfig.accentColor}
                onToggle={() =>
                  updatePortalConfig({
                    requireApprovalForPosts: !portalConfig.requireApprovalForPosts,
                  })
                }
              />
              <ToggleRow
                title="Modo manutenção (exibir aviso)"
                desc="Sinaliza manutenção programada para usuários comuns (DP mantém acesso total)."
                checked={portalConfig.maintenanceMode ?? false}
                accentColor="#dc2626"
                onToggle={() =>
                  updatePortalConfig({
                    maintenanceMode: !(portalConfig.maintenanceMode ?? false),
                  })
                }
              />
            </div>
          </section>
        </div>
      )}


      {/* TAB: Notificações */}
      {tab === 'integracoes' && (
        <section className="max-w-3xl bg-white border border-slate-200 rounded-xl p-6 space-y-5">
          <div className="flex items-center gap-2 border-b border-slate-100 pb-3">
            <Bell className="h-4 w-4 text-blue-700" />
            <h2 className="font-display text-base font-semibold text-slate-900">
              Alertas e notificações automáticas
            </h2>
          </div>

          <div className="divide-y divide-slate-100">
            <ToggleRow
              title="Resumo semanal por e-mail"
              desc="Dispara toda segunda-feira às 08h com comunicados e campanhas ativas."
              checked={portalConfig.emailDigestEnabled}
              accentColor={portalConfig.accentColor}
              onToggle={() =>
                updatePortalConfig({ emailDigestEnabled: !portalConfig.emailDigestEnabled })
              }
            />
            <ToggleRow
              title="Notificações push em dispositivos móveis"
              desc="Alerta imediato para comunicados urgentes e confirmações pendentes."
              checked={portalConfig.pushMobileEnabled}
              accentColor={portalConfig.accentColor}
              onToggle={() =>
                updatePortalConfig({ pushMobileEnabled: !portalConfig.pushMobileEnabled })
              }
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-3 border-t border-slate-100">
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Aviso prévio de feriado / ponto facultativo (horas)
              </label>
              <input
                type="number"
                min={12}
                max={168}
                value={holidayHours}
                onChange={(e) => setHolidayHours(Number(e.target.value))}
                className="w-full h-9 px-3 rounded-lg border border-slate-300 text-sm tabular-nums"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Lembrete de documento obrigatório (dias)
              </label>
              <input
                type="number"
                min={1}
                max={30}
                value={docReminderDays}
                onChange={(e) => setDocReminderDays(Number(e.target.value))}
                className="w-full h-9 px-3 rounded-lg border border-slate-300 text-sm tabular-nums"
              />
            </div>
          </div>

          <div className="flex justify-end pt-3 border-t border-slate-100">
            <button
              type="button"
              onClick={() =>
                updatePortalConfig({
                  holidayAlertHoursBefore: holidayHours,
                  mandatoryDocReminderDays: docReminderDays,
                })
              }
              className="px-5 py-2.5 rounded-lg text-xs font-semibold text-white hover:opacity-90 transition-opacity"
              style={{ backgroundColor: portalConfig.accentColor }}
            >
              Salvar alertas e notificações
            </button>
          </div>
        </section>
      )}

      {/* TAB: AUTOMAÇÃO (GENTE E GESTÃO) */}
      {tab === 'automacao' && (
        <div className="space-y-6">
          <section className="bg-white border border-slate-200 rounded-xl p-6 space-y-5">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-100 pb-4">
              <div>
                <h2 className="font-display text-base font-bold text-slate-900">
                  Publicações automáticas na Rede Social — Gente e Gestão
                </h2>
                <p className="text-xs text-slate-500 mt-0.5">
                  Configure um template para cada quadro da página inicial (Aniversariantes do dia, Tempo de empresa e Quem chegou). Sempre que houver alguém nesses marcos, a postagem é enviada automaticamente para a Rede Social.
                </p>
              </div>
              <button
                type="button"
                onClick={() => {
                  updatePortalConfig({ autoCelebrate: autoForm });
                  runAutomatedCelebrations(autoForm);
                }}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold whitespace-nowrap shrink-0"
              >
                <Play className="h-3.5 w-3.5" />
                <span>Executar rotina de hoje agora</span>
              </button>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
              <div className="lg:col-span-7 divide-y divide-slate-100">
                <ToggleRow
                  title="Ativar automação na Rede Social"
                  desc="Publica automaticamente pela conta institucional sempre que houver comemoração."
                  checked={autoForm.enabled}
                  accentColor={portalConfig.accentColor}
                  onToggle={() => setAutoForm((p) => ({ ...p, enabled: !p.enabled }))}
                />
                <ToggleRow
                  title="Aniversariantes do dia"
                  desc="Espelha o quadro da página inicial e posta parabéns na Rede Social na data de nascimento."
                  checked={autoForm.autoBirthday}
                  accentColor={portalConfig.accentColor}
                  onToggle={() => setAutoForm((p) => ({ ...p, autoBirthday: !p.autoBirthday }))}
                />
                <ToggleRow
                  title="Tempo de empresa"
                  desc="Celebra 1, 2, 5, 10+ anos de casa na Rede Social usando a data de admissão."
                  checked={autoForm.autoTenure}
                  accentColor={portalConfig.accentColor}
                  onToggle={() => setAutoForm((p) => ({ ...p, autoTenure: !p.autoTenure }))}
                />
                <ToggleRow
                  title="Quem chegou (Boas-vindas)"
                  desc="Publica automaticamente as boas-vindas na Rede Social para novos colaboradores cadastrados."
                  checked={autoForm.autoWelcome}
                  accentColor={portalConfig.accentColor}
                  onToggle={() => setAutoForm((p) => ({ ...p, autoWelcome: !p.autoWelcome }))}
                />
              </div>
              <div className="lg:col-span-5 bg-slate-50 border border-slate-200 rounded-xl p-4 space-y-3 h-fit">
                <div>
                  <label className="block text-xs font-semibold text-slate-800 mb-1">
                    Conta institucional remetente
                  </label>
                  <select
                    value={autoForm.accountId}
                    onChange={(e) => setAutoForm((p) => ({ ...p, accountId: e.target.value }))}
                    className="w-full h-9 px-2.5 rounded-lg border border-slate-300 bg-white text-xs"
                  >
                    {employees
                      .filter((e) => e.isInstitutional || e.accessRole === 'administrador' || e.accessRole === 'analista_dp')
                      .slice(0, 12)
                      .map((acc) => (
                        <option key={acc.id} value={acc.id}>
                          {acc.name} {acc.isInstitutional ? '(Institucional)' : `(${acc.role})`}
                        </option>
                      ))}
                  </select>
                </div>
                <p className="text-[11px] text-slate-600 leading-relaxed">
                  Variáveis disponíveis nos templates:{' '}
                  <code className="font-mono bg-white border border-slate-200 px-1 rounded">{'{nome}'}</code>{' '}
                  <code className="font-mono bg-white border border-slate-200 px-1 rounded">{'{primeiro_nome}'}</code>{' '}
                  <code className="font-mono bg-white border border-slate-200 px-1 rounded">{'{anos}'}</code>{' '}
                  <code className="font-mono bg-white border border-slate-200 px-1 rounded">{'{cargo}'}</code>{' '}
                  <code className="font-mono bg-white border border-slate-200 px-1 rounded">{'{unidade}'}</code>{' '}
                  <code className="font-mono bg-white border border-slate-200 px-1 rounded">{'{departamento}'}</code>
                </p>
              </div>
            </div>
          </section>

          <div className="grid grid-cols-1 xl:grid-cols-3 gap-5">
            {(
              [
                {
                  key: 'birthday',
                  title: 'Aniversariantes do dia',
                  tag: '#AniversarianteDoDia',
                  imgKey: 'birthdayTemplateImage' as const,
                  txtKey: 'birthdayTemplateText' as const,
                },
                {
                  key: 'tenure',
                  title: 'Tempo de empresa',
                  tag: '#TempoDeEmpresa',
                  imgKey: 'tenureTemplateImage' as const,
                  txtKey: 'tenureTemplateText' as const,
                },
                {
                  key: 'welcome',
                  title: 'Quem chegou (Boas-vindas)',
                  tag: '#QuemChegou',
                  imgKey: 'welcomeTemplateImage' as const,
                  txtKey: 'welcomeTemplateText' as const,
                },
              ]
            ).map((tpl) => {
              const previewText = (autoForm[tpl.txtKey] || '')
                .replace(/\{nome\}/g, 'Mariana Duarte')
                .replace(/\{primeiro_nome\}/g, 'Mariana')
                .replace(/\{anos\}/g, '5 anos')
                .replace(/\{cargo\}/g, 'Consultora de Vendas')
                .replace(/\{unidade\}/g, 'Volkswagen JRCA — Maceió (AL)')
                .replace(/\{departamento\}/g, 'Comercial');

              return (
                <section
                  key={tpl.key}
                  className="bg-white border border-slate-200 rounded-xl p-5 space-y-3.5"
                >
                  <div className="flex items-center justify-between gap-2">
                    <h3 className="font-display text-sm font-bold text-slate-900">{tpl.title}</h3>
                    <span className="font-mono text-[10px] font-semibold text-slate-500 bg-slate-100 px-2 py-0.5 rounded">
                      {tpl.tag}
                    </span>
                  </div>
                  <div className="aspect-[16/9] rounded-lg overflow-hidden bg-slate-100 border border-slate-200">
                    {autoForm[tpl.imgKey] ? (
                      <SafeImage src={autoForm[tpl.imgKey]} alt={tpl.title} />
                    ) : (
                      <div className="h-full w-full flex items-center justify-center text-xs text-slate-400">
                        Sem imagem padrão
                      </div>
                    )}
                  </div>
                  <label className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-300 bg-white hover:bg-slate-50 text-xs font-medium text-slate-700 cursor-pointer">
                    <Upload className="h-3.5 w-3.5" />
                    <span>Trocar imagem padrão</span>
                    <input
                      type="file"
                      accept="image/*"
                      className="sr-only"
                      onChange={(e) => handleTemplateUpload(tpl.imgKey, e.target.files?.[0])}
                    />
                  </label>
                  <div>
                    <label className="block text-[11px] font-medium text-slate-600 mb-1">
                      Texto do template
                    </label>
                    <textarea
                      rows={4}
                      value={autoForm[tpl.txtKey]}
                      onChange={(e) => setAutoForm((p) => ({ ...p, [tpl.txtKey]: e.target.value }))}
                      className="w-full px-3 py-2 rounded-lg border border-slate-300 text-xs leading-relaxed focus:outline-none focus:border-blue-600"
                    />
                  </div>
                  <div className="rounded-lg bg-slate-50 border border-slate-200 p-3">
                    <p className="text-[10px] font-semibold uppercase tracking-wider text-slate-400 mb-1">
                      Prévia na Rede Social
                    </p>
                    <p className="text-[11px] text-slate-700 leading-relaxed line-clamp-3">
                      {previewText}
                    </p>
                  </div>
                </section>
              );
            })}
          </div>

          <div className="flex justify-end">
            <button
              type="button"
              onClick={() => updatePortalConfig({ autoCelebrate: autoForm })}
              className="px-5 py-2.5 rounded-lg text-xs font-semibold text-white hover:opacity-90 transition-opacity"
              style={{ backgroundColor: portalConfig.accentColor }}
            >
              Salvar automações e templates
            </button>
          </div>

          {/* Fila de próximas celebrações e histórico de automações */}
          <div className="grid grid-cols-1 xl:grid-cols-2 gap-6 pt-2">
            {/* Fila dos próximos 7 dias */}
            {(() => {
              const upcomingDays = ['12-23', '12-24', '12-25', '12-26', '12-27', '12-28', '12-29'];
              const queueItems: {
                key: string;
                mmdd: string;
                dayLabel: string;
                type: 'Aniversário' | 'Tempo de empresa';
                employeeName: string;
                unit: string;
                detail: string;
              }[] = [];

              employees
                .filter((e) => e.active && !e.isInstitutional)
                .forEach((emp) => {
                  if (upcomingDays.includes(emp.birthday)) {
                    queueItems.push({
                      key: `bday-${emp.id}`,
                      mmdd: emp.birthday,
                      dayLabel: `${emp.birthday.slice(3, 5)}/12`,
                      type: 'Aniversário',
                      employeeName: emp.name,
                      unit: emp.unit,
                      detail: 'Parabéns na Rede Social',
                    });
                  }
                  const hireMmDd = emp.hireDate ? emp.hireDate.slice(5, 10) : '';
                  const hireYear = emp.hireDate ? Number(emp.hireDate.slice(0, 4)) : 2026;
                  const years = 2026 - hireYear;
                  if (upcomingDays.includes(hireMmDd) && years >= 1) {
                    queueItems.push({
                      key: `tenure-${emp.id}`,
                      mmdd: hireMmDd,
                      dayLabel: `${hireMmDd.slice(3, 5)}/12`,
                      type: 'Tempo de empresa',
                      employeeName: emp.name,
                      unit: emp.unit,
                      detail: years === 1 ? '1 ano de casa' : `${years} anos de casa`,
                    });
                  }
                });

              queueItems.sort((a, b) => (a.mmdd > b.mmdd ? 1 : a.mmdd < b.mmdd ? -1 : a.employeeName.localeCompare(b.employeeName)));

              return (
                <section className="bg-white border border-slate-200 rounded-xl p-5 space-y-4">
                  <div className="flex items-center justify-between gap-2 border-b border-slate-100 pb-3">
                    <div className="flex items-center gap-2">
                      <CalendarClock className="h-4 w-4 text-slate-600" />
                      <h3 className="font-display text-sm font-bold text-slate-900">
                        Fila de próximas celebrações (7 dias)
                      </h3>
                    </div>
                    <span className="text-[11px] font-mono font-semibold text-slate-500 tabular-nums">
                      {queueItems.length} agendadas
                    </span>
                  </div>
                  {queueItems.length === 0 ? (
                    <p className="text-xs text-slate-500 py-6 text-center">
                      Nenhuma celebração prevista entre 23/12 e 29/12.
                    </p>
                  ) : (
                    <div className="divide-y divide-slate-100 max-h-80 overflow-y-auto">
                      {queueItems.slice(0, 20).map((item) => (
                        <div key={item.key} className="py-2.5 flex items-center justify-between gap-3">
                          <div className="flex items-center gap-3 min-w-0">
                            <span className="w-12 py-1 rounded-md bg-slate-100 text-slate-800 font-mono text-[11px] font-bold text-center tabular-nums shrink-0">
                              {item.dayLabel}
                            </span>
                            <div className="min-w-0">
                              <p className="text-xs font-semibold text-slate-900 truncate">
                                {item.employeeName}
                              </p>
                              <p className="text-[11px] text-slate-500 truncate">
                                {item.detail} · {item.unit.split(' — ')[0]}
                              </p>
                            </div>
                          </div>
                          <span
                            className={`px-2 py-0.5 rounded-full text-[10px] font-semibold shrink-0 border ${
                              item.type === 'Aniversário'
                                ? 'bg-blue-50 text-blue-700 border-blue-200'
                                : 'bg-emerald-50 text-emerald-700 border-emerald-200'
                            }`}
                          >
                            {item.type}
                          </span>
                        </div>
                      ))}
                    </div>
                  )}
                </section>
              );
            })()}

            {/* Histórico de automações publicadas */}
            {(() => {
              const autoPosts = publications
                .filter((p) => p.isAutomated)
                .sort((a, b) => (a.publishedAt < b.publishedAt ? 1 : -1));

              return (
                <section className="bg-white border border-slate-200 rounded-xl p-5 space-y-4">
                  <div className="flex items-center justify-between gap-2 border-b border-slate-100 pb-3">
                    <div className="flex items-center gap-2">
                      <History className="h-4 w-4 text-slate-600" />
                      <h3 className="font-display text-sm font-bold text-slate-900">
                        Histórico de automações publicadas
                      </h3>
                    </div>
                    <span className="text-[11px] font-mono font-semibold text-slate-500 tabular-nums">
                      {autoPosts.length} post(s)
                    </span>
                  </div>
                  {autoPosts.length === 0 ? (
                    <p className="text-xs text-slate-500 py-6 text-center">
                      Nenhuma publicação automática registrada ainda. Clique em &quot;Executar rotina de hoje agora&quot; para gerar os posts de hoje.
                    </p>
                  ) : (
                    <div className="divide-y divide-slate-100 max-h-80 overflow-y-auto">
                      {autoPosts.slice(0, 20).map((post) => {
                        const authorAcc = employees.find((e) => e.id === post.authorId);
                        const rec = post.recognizedEmployeeId
                          ? employees.find((e) => e.id === post.recognizedEmployeeId)
                          : undefined;
                        return (
                          <div key={post.id} className="py-2.5 space-y-1">
                            <div className="flex items-center justify-between gap-2">
                              <p className="text-xs font-semibold text-slate-900 truncate">
                                {post.title} {rec ? `— ${rec.name}` : ''}
                              </p>
                              <span className="text-[11px] font-mono text-slate-500 tabular-nums shrink-0">
                                {post.publishedAt.split('-').reverse().join('/')}
                              </span>
                            </div>
                            <p className="text-[11px] text-slate-600 line-clamp-2">{post.content}</p>
                            <div className="flex items-center gap-2 text-[10px] text-slate-500">
                              <span className="px-1.5 py-0.5 rounded bg-slate-100 font-medium text-slate-700">
                                {authorAcc?.name || 'Gente e Gestão'}
                              </span>
                              <span>·</span>
                              <span className="tabular-nums">{post.likes} reações</span>
                              <span>·</span>
                              <span className="tabular-nums">{post.comments.length} comentários</span>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </section>
              );
            })()}
          </div>
        </div>
      )}

      {/* Modal: Edit Store Metadata */}
      <Modal
        open={!!editingUnit}
        onClose={() => setEditingUnit(null)}
        title="Dados da unidade / loja"
        subtitle={editingUnit || undefined}
        footer={
          <>
            <button
              type="button"
              onClick={() => setEditingUnit(null)}
              className="px-4 py-2 rounded-lg border border-slate-200 text-xs font-medium text-slate-700"
            >
              Cancelar
            </button>
            <button
              type="button"
              onClick={saveUnitMeta}
              className="px-4 py-2 rounded-lg text-xs font-semibold text-white"
              style={{ backgroundColor: portalConfig.accentColor }}
            >
              Salvar loja
            </button>
          </>
        }
      >
        <div className="space-y-3.5">
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">
              Gestor responsável
            </label>
            <input
              type="text"
              value={unitMetaForm.manager || ''}
              onChange={(e) => setUnitMetaForm({ ...unitMetaForm, manager: e.target.value })}
              placeholder="Ex.: Rafael Monteiro"
              className="w-full h-9 px-3 rounded-lg border border-slate-300 text-sm"
            />
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Telefone</label>
              <input
                type="text"
                value={unitMetaForm.phone || ''}
                onChange={(e) => setUnitMetaForm({ ...unitMetaForm, phone: e.target.value })}
                placeholder="(82) 3311-0000"
                className="w-full h-9 px-3 rounded-lg border border-slate-300 text-sm font-mono"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Horário de funcionamento
              </label>
              <input
                type="text"
                value={unitMetaForm.hours || ''}
                onChange={(e) => setUnitMetaForm({ ...unitMetaForm, hours: e.target.value })}
                className="w-full h-9 px-3 rounded-lg border border-slate-300 text-sm"
              />
            </div>
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">Endereço</label>
            <input
              type="text"
              value={unitMetaForm.address || ''}
              onChange={(e) => setUnitMetaForm({ ...unitMetaForm, address: e.target.value })}
              placeholder="Av. Principal, 1000 — Centro"
              className="w-full h-9 px-3 rounded-lg border border-slate-300 text-sm"
            />
          </div>
        </div>
      </Modal>
    </div>
  );
};
