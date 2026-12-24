import React, { useState } from 'react';
import {
  ArrowDown,
  ArrowUp,
  ExternalLink,
  Eye,
  EyeOff,
  LayoutTemplate,
  Palette,
  RotateCcw,
} from 'lucide-react';
import { useIntranet } from '../../context/IntranetContext';
import { SafeImage } from '../shared/SafeImage';
import { BrandMark } from '../shared/BrandMark';

type BuilderTab = 'inicio' | 'identidade';

const ACCENT_PRESETS = [
  { label: 'Azul JRCA', value: '#1d4ed8' },
  { label: 'Azul Royal', value: '#2563eb' },
  { label: 'Azul Marinho', value: '#0f172a' },
  { label: 'Vermelho JRCA', value: '#dc2626' },
  { label: 'Índigo Executivo', value: '#3730a3' },
];

const SECONDARY_PRESETS = [
  { label: 'Vermelho JRCA', value: '#dc2626' },
  { label: 'Rubi Escuro', value: '#b91c1c' },
  { label: 'Azul Royal', value: '#1d4ed8' },
  { label: 'Preto Grafite', value: '#0f172a' },
];

export const AdminHomepageBuilder: React.FC = () => {
  const {
    homepageWidgets,
    banners,
    portalConfig,
    employees,
    isFullAdmin,
    updateWidget,
    moveWidget,
    submitApprovalRequest,
    setWorkspace,
    updatePortalConfig,
    pushToast,
  } = useIntranet();

  const [builderTab, setBuilderTab] = useState<BuilderTab>('inicio');
  const [companyName, setCompanyName] = useState(portalConfig.companyName);
  const [portalName, setPortalName] = useState(portalConfig.portalName);
  const [portalTagline, setPortalTagline] = useState(portalConfig.portalTagline || '');

  const handleBrandAssetUpload = (field: 'brandLogoUrl', file?: File) => {
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        updatePortalConfig({ [field]: reader.result });
        pushToast(
          'Identidade atualizada',
          field === 'brandLogoUrl'
            ? 'Nova logo aplicada no portal.'
            : 'Identidade atualizada.',
          'success'
        );
      }
    };
    reader.readAsDataURL(file);
  };

  const sorted = [...homepageWidgets].sort((a, b) => a.order - b.order);
  const enabledSorted = sorted.filter((w) => w.enabled);
  const activeBanner = banners.find((b) => b.active);

  const previewBanner = enabledSorted.find((w) => w.id === 'banner');
  const previewMain = enabledSorted.filter((w) => w.column === 'main');
  const previewSide = enabledSorted.filter((w) => w.column === 'side');

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-bold text-slate-900 tracking-tight">
            Personalização do Portal
          </h1>
          <p className="text-sm text-slate-600 mt-1">
            Ative, desative, reordene e edite os blocos da página inicial com pré-visualização em tempo real.
            {!isFullAdmin && (
              <span className="text-amber-700 font-medium ml-1">
                Alterações estruturais são enviadas para aprovação do Gestor do DP.
              </span>
            )}
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => {
              if (isFullAdmin) {
                pushToast(
                  'Layout publicado',
                  'A nova organização da página inicial já está visível para os colaboradores.'
                );
              } else {
                submitApprovalRequest({
                  type: 'layout',
                  title: 'Atualização da página inicial do portal',
                  summary: `Proposta com ${enabledSorted.length} blocos ativos e nova ordenação enviada pelo DP.`,
                  widgetPayload: sorted.map((w) => ({ ...w })),
                });
              }
            }}
            className="px-4 py-2 rounded-lg text-xs font-semibold text-white whitespace-nowrap"
            style={{ backgroundColor: portalConfig.accentColor }}
          >
            {isFullAdmin ? 'Salvar alterações' : 'Enviar layout para aprovação'}
          </button>
          <button
            type="button"
            onClick={() => setWorkspace('portal')}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-slate-200 bg-white text-xs font-medium text-slate-700 hover:bg-slate-50 whitespace-nowrap"
          >
            <ExternalLink className="h-3.5 w-3.5" />
            <span>Abrir portal</span>
          </button>
        </div>
      </div>

      {/* Sub-abas de personalização */}
      <div className="flex items-center gap-1 p-1 bg-slate-200/70 rounded-xl w-fit">
        {(
          [
            { id: 'inicio', label: 'Página inicial', icon: LayoutTemplate },
            { id: 'identidade', label: 'Identidade visual', icon: Palette },
          ] as { id: BuilderTab; label: string; icon: React.ComponentType<{ className?: string }> }[]
        ).map((t) => {
          const Icon = t.icon;
          const active = builderTab === t.id;
          return (
            <button
              key={t.id}
              type="button"
              onClick={() => setBuilderTab(t.id)}
              className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap ${
                active ? 'bg-white text-slate-950 shadow-xs' : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <Icon className="h-3.5 w-3.5" />
              <span>{t.label}</span>
            </button>
          );
        })}
      </div>

      {builderTab === 'inicio' && (
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
        {/* Left: Widget Controls */}
        <section className="xl:col-span-5 bg-white border border-slate-200 rounded-xl divide-y divide-slate-100">
          <div className="px-5 py-3.5 bg-slate-50 border-b border-slate-200">
            <p className="text-xs font-semibold text-slate-800">
              Componentes da página inicial ({enabledSorted.length}/{sorted.length} ativos)
            </p>
          </div>
          {sorted.map((w, idx) => (
            <div
              key={w.id}
              className={`p-4 space-y-2.5 transition-opacity ${w.enabled ? '' : 'opacity-55'}`}
            >
              <div className="flex items-center justify-between gap-3">
                <div className="min-w-0 flex-1">
                  <input
                    type="text"
                    value={w.title}
                    onChange={(e) => updateWidget(w.id, { title: e.target.value })}
                    className="w-full text-sm font-semibold text-slate-900 bg-transparent border-b border-transparent hover:border-slate-200 focus:border-blue-600 focus:outline-none pb-0.5"
                  />
                  <p className="text-[11px] text-slate-500 mt-0.5">{w.description}</p>
                </div>

                <div className="flex items-center gap-1 shrink-0">
                  <button
                    type="button"
                    disabled={idx === 0}
                    onClick={() => moveWidget(w.id, 'up')}
                    aria-label="Mover para cima"
                    className="p-1.5 rounded text-slate-400 hover:text-slate-900 hover:bg-slate-100 disabled:opacity-30"
                  >
                    <ArrowUp className="h-3.5 w-3.5" />
                  </button>
                  <button
                    type="button"
                    disabled={idx === sorted.length - 1}
                    onClick={() => moveWidget(w.id, 'down')}
                    aria-label="Mover para baixo"
                    className="p-1.5 rounded text-slate-400 hover:text-slate-900 hover:bg-slate-100 disabled:opacity-30"
                  >
                    <ArrowDown className="h-3.5 w-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => updateWidget(w.id, { enabled: !w.enabled })}
                    aria-label={w.enabled ? 'Ocultar componente' : 'Exibir componente'}
                    className={`p-1.5 rounded transition-colors ${
                      w.enabled
                        ? 'text-blue-700 bg-blue-50 hover:bg-blue-100'
                        : 'text-slate-400 bg-slate-100 hover:text-slate-700'
                    }`}
                  >
                    {w.enabled ? <Eye className="h-3.5 w-3.5" /> : <EyeOff className="h-3.5 w-3.5" />}
                  </button>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-3 text-[11px] text-slate-600">
                <label className="inline-flex items-center gap-1.5">
                  <span>Itens:</span>
                  <select
                    value={w.maxItems}
                    onChange={(e) => updateWidget(w.id, { maxItems: Number(e.target.value) })}
                    className="h-6 px-1.5 rounded border border-slate-200 bg-white text-[11px] tabular-nums"
                  >
                    {[1, 2, 3, 4, 5].map((n) => (
                      <option key={n} value={n}>{n}</option>
                    ))}
                  </select>
                </label>
                <label className="inline-flex items-center gap-1.5">
                  <span>Público:</span>
                  <select
                    value={w.audience}
                    onChange={(e) => updateWidget(w.id, { audience: e.target.value })}
                    className="h-6 px-1.5 rounded border border-slate-200 bg-white text-[11px]"
                  >
                    <option>Toda a empresa</option>
                    <option>Apenas lojas</option>
                    <option>Volkswagen JRCA — Maceió (AL)</option>
                    <option>Por equipe</option>
                  </select>
                </label>
                <span className="text-slate-400 ml-auto">
                  {w.column === 'full' ? 'Largura total' : w.column === 'main' ? 'Coluna principal' : 'Lateral'}
                </span>
              </div>
            </div>
          ))}
        </section>

        {/* Right: Live Mini Portal Preview */}
        <section className="xl:col-span-7 xl:sticky xl:top-20 space-y-2">
          <div className="flex items-center justify-between text-xs text-slate-500">
            <span className="font-medium">Pré-visualização ao vivo da página inicial</span>
            <span>{portalConfig.portalName}</span>
          </div>

          <div className="bg-slate-100 border border-slate-300 rounded-2xl p-4 space-y-4">
            {/* Mock Mini Topbar */}
            <div className="h-8 bg-white rounded-lg border border-slate-200 px-3 flex items-center justify-between">
              <BrandMark size="sm" />
              <div className="h-3.5 w-32 bg-slate-100 rounded" />
              <div className="h-5 w-5 rounded-full bg-slate-200" />
            </div>

            {/* Banner Preview */}
            {previewBanner && activeBanner && (
              <div className="relative rounded-xl overflow-hidden aspect-[21/7] bg-slate-900">
                <SafeImage
                  src={activeBanner.imageUrl}
                  tabletSrc={activeBanner.tabletImageUrl}
                  mobileSrc={activeBanner.mobileImageUrl}
                  alt={activeBanner.title}
                />
                <div className="absolute inset-0 bg-gradient-to-t from-slate-950/85 via-slate-950/35 to-transparent p-4 flex flex-col justify-end">
                  <p className="text-xs font-semibold text-white/80">{previewBanner.title}</p>
                  <p className="text-sm font-bold text-white line-clamp-1">{activeBanner.title}</p>
                </div>
              </div>
            )}

            {/* 2-Column Live Grid */}
            <div className="grid grid-cols-1 sm:grid-cols-12 gap-3 items-start">
              <div className="sm:col-span-8 space-y-3">
                {previewMain.length === 0 ? (
                  <div className="bg-white border border-dashed border-slate-300 rounded-xl p-6 text-center text-xs text-slate-400">
                    Nenhum bloco ativo na coluna principal
                  </div>
                ) : (
                  previewMain.map((w) => (
                    <div key={w.id} className="bg-white border border-slate-200 rounded-xl p-3.5 space-y-2">
                      <div className="flex items-center justify-between">
                        <p className="text-xs font-semibold text-slate-900">{w.title}</p>
                        <span className="text-[10px] text-slate-400 tabular-nums">
                          {w.maxItems} item(ns) · {w.audience}
                        </span>
                      </div>
                      <div className="space-y-1.5">
                        {Array.from({ length: Math.min(w.maxItems, 3) }).map((_, i) => (
                          <div key={i} className="h-8 rounded-lg bg-slate-50 border border-slate-100 px-2.5 flex items-center gap-2">
                            <div className="h-4 w-4 rounded bg-slate-200 shrink-0" />
                            <div className="h-2 bg-slate-200 rounded flex-1" />
                            <div className="h-2 w-10 bg-slate-100 rounded" />
                          </div>
                        ))}
                      </div>
                    </div>
                  ))
                )}
              </div>

              <div className="sm:col-span-4 space-y-3">
                {previewSide.length === 0 ? (
                  <div className="bg-white border border-dashed border-slate-300 rounded-xl p-4 text-center text-[11px] text-slate-400">
                    Lateral vazia
                  </div>
                ) : (
                  previewSide.map((w) => (
                    <div key={w.id} className="bg-white border border-slate-200 rounded-xl p-3 space-y-2">
                      <p className="text-[11px] font-semibold text-slate-900 truncate">{w.title}</p>
                      <div className="space-y-1.5">
                        {Array.from({ length: Math.min(w.maxItems, 2) }).map((_, i) => (
                          <div key={i} className="flex items-center gap-2">
                            <div className="h-5 w-5 rounded-full bg-slate-200 shrink-0" />
                            <div className="h-2 bg-slate-200 rounded flex-1" />
                          </div>
                        ))}
                      </div>
                    </div>
                  ))
                )}
              </div>
            </div>
          </div>
        </section>
      </div>
      )}

      {/* TAB: Identidade visual */}
      {builderTab === 'identidade' && (
        <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
          <section className="xl:col-span-7 bg-white border border-slate-200 rounded-xl p-6 space-y-6">
            <div className="border-b border-slate-100 pb-3">
              <h2 className="font-display text-base font-semibold text-slate-900">
                Identidade institucional e cores da marca
              </h2>
              <p className="text-xs text-slate-500 mt-0.5">
                Aplicada imediatamente ao Portal do Colaborador, ao Painel DP e à tela de login.
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Razão / Nome do grupo
                </label>
                <input
                  type="text"
                  value={companyName}
                  onChange={(e) => setCompanyName(e.target.value)}
                  className="w-full h-10 px-3 rounded-lg border border-slate-300 text-sm focus:outline-none focus:border-blue-600"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Nome exibido no portal
                </label>
                <input
                  type="text"
                  value={portalName}
                  onChange={(e) => setPortalName(e.target.value)}
                  className="w-full h-10 px-3 rounded-lg border border-slate-300 text-sm focus:outline-none focus:border-blue-600"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Slogan / subtítulo institucional
                <span className="ml-1 font-normal text-slate-400">(exibido na tela de login)</span>
              </label>
              <input
                type="text"
                value={portalTagline}
                onChange={(e) => setPortalTagline(e.target.value)}
                placeholder="Ex.: Conectando pessoas, lojas e resultados em todo o Grupo JRCA."
                className="w-full h-10 px-3 rounded-lg border border-slate-300 text-sm focus:outline-none focus:border-blue-600"
              />
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6 pt-2 border-t border-slate-100">
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-2">
                  Cor primária (botões, links e destaques)
                </label>
                <div className="flex flex-wrap gap-2">
                  {ACCENT_PRESETS.map((preset) => {
                    const active = portalConfig.accentColor === preset.value;
                    return (
                      <button
                        key={preset.value}
                        type="button"
                        onClick={() => updatePortalConfig({ accentColor: preset.value })}
                        className={`inline-flex items-center gap-2 px-3 py-2 rounded-lg border text-xs font-medium transition-all ${
                          active
                            ? 'border-slate-950 bg-slate-50 text-slate-950 ring-1 ring-slate-950'
                            : 'border-slate-200 text-slate-600 hover:bg-slate-50'
                        }`}
                      >
                        <span
                          className="h-3.5 w-3.5 rounded-full shrink-0"
                          style={{ backgroundColor: preset.value }}
                        />
                        <span>{preset.label}</span>
                      </button>
                    );
                  })}
                </div>
                <div className="flex items-center gap-2 mt-3">
                  <input
                    type="color"
                    value={portalConfig.accentColor}
                    onChange={(e) => updatePortalConfig({ accentColor: e.target.value })}
                    aria-label="Cor primária personalizada"
                    className="h-9 w-12 rounded-lg border border-slate-300 bg-white cursor-pointer"
                  />
                  <input
                    type="text"
                    value={portalConfig.accentColor}
                    onChange={(e) => {
                      const v = e.target.value;
                      if (/^#[0-9a-fA-F]{0,6}$/.test(v)) updatePortalConfig({ accentColor: v });
                    }}
                    className="h-9 w-28 px-2.5 rounded-lg border border-slate-300 text-xs font-mono uppercase"
                    placeholder="#1d4ed8"
                  />
                  <span className="text-[11px] text-slate-400">cor personalizada</span>
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 mb-2">
                  Cor secundária (alertas e badges JRCA)
                </label>
                <div className="flex flex-wrap gap-2">
                  {SECONDARY_PRESETS.map((preset) => {
                    const active =
                      (portalConfig.secondaryAccentColor || '#dc2626') === preset.value;
                    return (
                      <button
                        key={preset.value}
                        type="button"
                        onClick={() => updatePortalConfig({ secondaryAccentColor: preset.value })}
                        className={`inline-flex items-center gap-2 px-3 py-2 rounded-lg border text-xs font-medium transition-all ${
                          active
                            ? 'border-slate-950 bg-slate-50 text-slate-950 ring-1 ring-slate-950'
                            : 'border-slate-200 text-slate-600 hover:bg-slate-50'
                        }`}
                      >
                        <span
                          className="h-3.5 w-3.5 rounded-full shrink-0"
                          style={{ backgroundColor: preset.value }}
                        />
                        <span>{preset.label}</span>
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>

            <div className="pt-4 border-t border-slate-100">
              <label className="block text-xs font-medium text-slate-700 mb-2">
                Logotipo do portal
              </label>
              <div className="flex items-center gap-3">
                <div className="h-14 px-5 rounded-xl border border-slate-200 bg-slate-50 flex items-center justify-center overflow-hidden">
                  <BrandMark />
                </div>
                <label className="px-3.5 py-2 rounded-lg border border-slate-300 text-xs font-medium text-slate-700 hover:bg-slate-50 cursor-pointer transition-colors">
                  Enviar logo
                  <input
                    type="file"
                    accept="image/*"
                    className="hidden"
                    onChange={(e) => handleBrandAssetUpload('brandLogoUrl', e.target.files?.[0])}
                  />
                </label>
                {portalConfig.brandLogoUrl && (
                  <button
                    type="button"
                    onClick={() => updatePortalConfig({ brandLogoUrl: undefined })}
                    className="inline-flex items-center gap-1 text-[11px] font-medium text-slate-500 hover:text-slate-800"
                  >
                    <RotateCcw className="h-3 w-3" />
                    Restaurar padrão
                  </button>
                )}
              </div>
              <p className="text-[11px] text-slate-400 mt-1.5">
                PNG/SVG com fundo transparente fica melhor. Aplicada no topo do portal, do painel e da tela de login.
              </p>
            </div>

            <div className="flex justify-end pt-2 border-t border-slate-100">
              <button
                type="button"
                onClick={() =>
                  updatePortalConfig({
                    companyName,
                    portalName,
                    portalTagline,
                  })
                }
                className="px-5 py-2.5 rounded-lg text-xs font-semibold text-white hover:opacity-90 transition-opacity"
                style={{ backgroundColor: portalConfig.accentColor }}
              >
                Salvar identidade visual
              </button>
            </div>
          </section>

          {/* Preview: portal com sidebar e topbar */}
          <aside className="xl:col-span-5 xl:sticky xl:top-20">
            <p className="text-xs font-medium text-slate-500 mb-2">Pré-visualização do portal</p>
            <div className="rounded-2xl border border-slate-300 overflow-hidden shadow-sm bg-slate-100">
              <div className="flex">
                {/* Sidebar mock */}
                <div className="w-36 shrink-0 bg-slate-950 p-3 space-y-1 hidden sm:block">
                  <div className="px-1.5 pb-2">
                    <BrandMark dark size="sm" />
                  </div>
                  {['Início', 'Mural', 'Rede Social', 'Documentos'].map((item, i) => (
                    <div
                      key={item}
                      className="px-2 py-1.5 rounded-md text-[10px] font-medium"
                      style={
                        i === 0
                          ? { backgroundColor: portalConfig.accentColor, color: '#fff' }
                          : { color: '#94a3b8' }
                      }
                    >
                      {item}
                    </div>
                  ))}
                </div>
                <div className="flex-1 min-w-0 bg-slate-50">
                  {/* Topbar mock */}
                  <div className="h-9 bg-white border-b border-slate-200 px-3 flex items-center justify-between">
                    <div className="h-2 w-20 bg-slate-200 rounded" />
                    <div className="flex items-center gap-1.5">
                      <div className="h-4 w-4 rounded-full" style={{ backgroundColor: portalConfig.secondaryAccentColor || '#dc2626' }} />
                      <div className="h-4 w-4 rounded-full bg-slate-300" />
                    </div>
                  </div>
                  <div className="p-3 space-y-2.5">
                    <div className="bg-white rounded-lg border border-slate-200 p-3">
                      <p className="text-[10px] font-semibold text-slate-800">{portalName || 'JRCA Hub'}</p>
                      <p className="text-[9px] text-slate-500 mt-0.5">{portalTagline || 'Portal do colaborador'}</p>
                      <div className="mt-2 flex gap-1.5">
                        <span
                          className="px-2 py-1 rounded text-[9px] font-semibold text-white"
                          style={{ backgroundColor: portalConfig.accentColor }}
                        >
                          Botão principal
                        </span>
                        <span
                          className="px-2 py-1 rounded text-[9px] font-semibold text-white"
                          style={{ backgroundColor: portalConfig.secondaryAccentColor || '#dc2626' }}
                        >
                          Destaque
                        </span>
                      </div>
                    </div>
                    <div className="grid grid-cols-3 gap-1.5">
                      {[0, 1, 2].map((i) => (
                        <div key={i} className="bg-white rounded-lg border border-slate-200 p-2 text-center">
                          <p className="text-[10px] font-bold text-slate-900">{[employees.length, portalConfig.units.length, portalConfig.departments.length][i]}</p>
                          <p className="text-[8px] text-slate-400">{['Pessoas', 'Lojas', 'Setores'][i]}</p>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </aside>
        </div>
      )}

    </div>
  );
};
