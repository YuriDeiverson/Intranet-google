import React, { useRef, useState } from 'react';
import {
  ArrowDown,
  ArrowUp,
  Edit3,
  Eye,
  EyeOff,
  Monitor,
  Plus,
  RotateCcw,
  Smartphone,
  Tablet,
  Trash2,
  UploadCloud,
} from 'lucide-react';
import { useIntranet } from '../../context/IntranetContext';
import { BannerItem, PortalPage } from '../../types/intranet';
import { GENERATED_IMAGES } from '../../data/mockData';
import { SafeImage } from '../shared/SafeImage';
import { Modal } from '../shared/Modal';

type BannerDevice = 'desktop' | 'tablet' | 'mobile';

const DEVICE_META: Record<
  BannerDevice,
  {
    label: string;
    dimensions: string;
    helper: string;
    icon: React.ComponentType<{ className?: string }>;
  }
> = {
  desktop: {
    label: 'Desktop',
    dimensions: '1920 × 720 px (21:8)',
    helper: 'Imagem principal para computadores e telas grandes.',
    icon: Monitor,
  },
  tablet: {
    label: 'Tablet',
    dimensions: '1200 × 525 px (16:7)',
    helper: 'Opcional. Se não enviada, o portal usa a imagem Desktop.',
    icon: Tablet,
  },
  mobile: {
    label: 'Mobile',
    dimensions: '800 × 600 px (4:3)',
    helper: 'Opcional. Se não enviada, o portal usa a imagem Tablet ou Desktop.',
    icon: Smartphone,
  },
};

const PRESET_OPTIONS = [
  { label: 'Volkswagen Maceió', url: GENERATED_IMAGES.heroAtrium },
  { label: 'Convenção', url: GENERATED_IMAGES.convention },
  { label: 'Bem-estar', url: GENERATED_IMAGES.wellbeing },
];

export const AdminBanners: React.FC = () => {
  const {
    banners,
    portalConfig,
    isFullAdmin,
    saveBanner,
    deleteBanner,
    moveBanner,
    submitApprovalRequest,
    pushToast,
  } = useIntranet();
  const [editing, setEditing] = useState<BannerItem | null>(null);
  const [activeDevice, setActiveDevice] = useState<BannerDevice>('desktop');
  const fileInputRef = useRef<HTMLInputElement>(null);

  const sorted = [...banners].sort((a, b) => a.order - b.order);

  const openNew = () => {
    setActiveDevice('desktop');
    setEditing({
      id: `ban-${Date.now()}`,
      title: '',
      description: '',
      imageUrl: GENERATED_IMAGES.heroAtrium,
      linkLabel: 'Saiba mais',
      targetPage: 'mural',
      startDate: '2026-12-22',
      endDate: '2027-01-31',
      active: true,
      order: sorted.length + 1,
    });
  };

  const openEdit = (banner: BannerItem) => {
    setActiveDevice('desktop');
    setEditing({ ...banner });
  };

  const getOwnImageForDevice = (banner: BannerItem, device: BannerDevice): string | undefined => {
    if (device === 'desktop') return banner.imageUrl;
    if (device === 'tablet') return banner.tabletImageUrl;
    return banner.mobileImageUrl;
  };

  const getPreviewImageForDevice = (banner: BannerItem, device: BannerDevice): string => {
    if (device === 'mobile') return banner.mobileImageUrl || banner.tabletImageUrl || banner.imageUrl;
    if (device === 'tablet') return banner.tabletImageUrl || banner.imageUrl;
    return banner.imageUrl;
  };

  const setImageForDevice = (device: BannerDevice, url: string | undefined) => {
    setEditing((prev) => {
      if (!prev) return prev;
      if (device === 'desktop') return { ...prev, imageUrl: url || GENERATED_IMAGES.heroAtrium };
      if (device === 'tablet') return { ...prev, tabletImageUrl: url };
      return { ...prev, mobileImageUrl: url };
    });
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file || !editing) return;
    if (!file.type.startsWith('image/')) {
      pushToast('Arquivo inválido', 'Envie uma imagem nos formatos JPG, PNG ou WebP.', 'warning');
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setImageForDevice(activeDevice, reader.result);
        pushToast(
          `Imagem ${DEVICE_META[activeDevice].label} carregada`,
          `${file.name} pronta para visualização.`
        );
      }
    };
    reader.readAsDataURL(file);
  };

  const getBannerVersionsLabel = (banner: BannerItem) => {
    const parts = ['Desktop'];
    if (banner.tabletImageUrl) parts.push('Tablet');
    if (banner.mobileImageUrl) parts.push('Mobile');
    return parts.join(' · ');
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-bold text-slate-900 tracking-tight">
            Gerenciamento de banners
          </h1>
          <p className="text-sm text-slate-600 mt-1">
            Configure o carrossel de destaque com imagens específicas para desktop, tablet e mobile.
            {!isFullAdmin && (
              <span className="text-amber-700 font-medium ml-1">
                Novos banners e edições passam pelo aval do Gestor do DP.
              </span>
            )}
          </p>
        </div>
        <button
          type="button"
          onClick={openNew}
          className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg text-xs font-semibold text-white whitespace-nowrap shrink-0 self-start sm:self-auto"
          style={{ backgroundColor: portalConfig.accentColor }}
        >
          <Plus className="h-3.5 w-3.5" />
          <span>Novo banner</span>
        </button>
      </div>

      <div className="space-y-4">
        {sorted.map((banner, idx) => {
          const customCount =
            1 + (banner.tabletImageUrl ? 1 : 0) + (banner.mobileImageUrl ? 1 : 0);

          return (
            <div
              key={banner.id}
              className={`bg-white border border-slate-200 rounded-xl overflow-hidden grid grid-cols-1 lg:grid-cols-12 ${
                banner.active ? '' : 'opacity-65'
              }`}
            >
              <div className="lg:col-span-5 relative aspect-[16/9] lg:aspect-auto min-h-[160px] bg-slate-900">
                <SafeImage
                  src={banner.imageUrl}
                  tabletSrc={banner.tabletImageUrl}
                  mobileSrc={banner.mobileImageUrl}
                  alt={banner.title}
                />
                <div className="absolute inset-0 bg-gradient-to-t from-slate-950/75 to-transparent flex items-end justify-between gap-2 p-4">
                  <span className="text-xs font-medium text-white/90">
                    Ordem #{idx + 1} · {banner.active ? 'Ativo no portal' : 'Desativado'}
                  </span>
                </div>
              </div>
              <div className="lg:col-span-7 p-4 sm:p-5 flex flex-col justify-between gap-4">
                <div>
                  <p className="text-xs text-slate-500 tabular-nums mb-1">
                    Exibição: {banner.startDate.split('-').reverse().join('/')} até{' '}
                    {banner.endDate.split('-').reverse().join('/')}
                  </p>
                  <h2 className="font-display text-lg font-semibold text-slate-900">{banner.title}</h2>
                  <p className="text-sm text-slate-600 mt-1">{banner.description}</p>
                  <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-slate-500 mt-2.5">
                    <span>
                      Botão: <strong className="text-slate-800">{banner.linkLabel}</strong> →{' '}
                      <span className="capitalize">{banner.targetPage}</span>
                    </span>
                    <span className="inline-flex items-center gap-1.5">
                      <Monitor className="h-3.5 w-3.5 text-slate-400" />
                      <span>
                        Versões ({customCount}/3):{' '}
                        <strong className="text-slate-800">{getBannerVersionsLabel(banner)}</strong>
                      </span>
                    </span>
                  </div>
                </div>
                <div className="flex flex-wrap items-center justify-between gap-2 pt-3 border-t border-slate-100">
                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      disabled={idx === 0}
                      onClick={() => moveBanner(banner.id, 'up')}
                      aria-label="Mover para cima"
                      className="p-1.5 rounded border border-slate-200 text-slate-600 hover:bg-slate-50 disabled:opacity-35"
                    >
                      <ArrowUp className="h-3.5 w-3.5" />
                    </button>
                    <button
                      type="button"
                      disabled={idx === sorted.length - 1}
                      onClick={() => moveBanner(banner.id, 'down')}
                      aria-label="Mover para baixo"
                      className="p-1.5 rounded border border-slate-200 text-slate-600 hover:bg-slate-50 disabled:opacity-35"
                    >
                      <ArrowDown className="h-3.5 w-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => saveBanner({ ...banner, active: !banner.active })}
                      className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded border border-slate-200 text-xs font-medium text-slate-700 hover:bg-slate-50"
                    >
                      {banner.active ? <EyeOff className="h-3.5 w-3.5" /> : <Eye className="h-3.5 w-3.5" />}
                      <span>{banner.active ? 'Desativar' : 'Ativar'}</span>
                    </button>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => openEdit(banner)}
                      className="inline-flex items-center gap-1 px-3 py-1.5 rounded border border-slate-200 text-xs font-medium text-slate-700 hover:bg-slate-50"
                    >
                      <Edit3 className="h-3.5 w-3.5" />
                      <span>Editar</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => deleteBanner(banner.id)}
                      aria-label="Excluir banner"
                      className="p-1.5 rounded text-slate-400 hover:text-rose-700 hover:bg-rose-50"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </div>
              </div>
            </div>
          );
        })}
      </div>

      <Modal
        open={!!editing}
        onClose={() => setEditing(null)}
        title={banners.some((b) => b.id === editing?.id) ? 'Editar banner' : 'Novo banner'}
        subtitle="Envie imagens adaptadas para cada tamanho de tela ou reutilize a versão Desktop."
        maxWidthClass="max-w-2xl"
        footer={
          editing && (
            <>
              <button
                type="button"
                onClick={() => setEditing(null)}
                className="px-4 py-2 rounded-lg border border-slate-200 text-xs font-medium text-slate-700"
              >
                Cancelar
              </button>
              <button
                type="button"
                onClick={() => {
                  if (!editing.title.trim()) return;
                  if (isFullAdmin) {
                    saveBanner(editing);
                  } else {
                    const isEdit = banners.some((b) => b.id === editing.id);
                    submitApprovalRequest({
                      type: 'banner',
                      title: editing.title,
                      summary: isEdit
                        ? 'Edição de banner existente enviada pelo DP para aprovação.'
                        : 'Novo banner responsivo enviado pelo DP para aprovação.',
                      bannerPayload: editing,
                    });
                  }
                  setEditing(null);
                }}
                className="px-4 py-2 rounded-lg text-xs font-semibold text-white"
                style={{ backgroundColor: portalConfig.accentColor }}
              >
                {isFullAdmin ? 'Salvar banner' : 'Enviar para aprovação'}
              </button>
            </>
          )
        }
      >
        {editing && (
          <div className="space-y-5">
            {/* Device selector tabs */}
            <div className="space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="inline-flex items-center gap-1 p-1 bg-slate-100 rounded-lg">
                  {(['desktop', 'tablet', 'mobile'] as BannerDevice[]).map((dev) => {
                    const meta = DEVICE_META[dev];
                    const DevIcon = meta.icon;
                    const active = activeDevice === dev;
                    const hasCustom = !!getOwnImageForDevice(editing, dev);
                    return (
                      <button
                        key={dev}
                        type="button"
                        onClick={() => setActiveDevice(dev)}
                        className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-medium transition-colors whitespace-nowrap ${
                          active
                            ? 'bg-white text-slate-900 shadow-xs'
                            : 'text-slate-600 hover:text-slate-900'
                        }`}
                      >
                        <DevIcon className="h-3.5 w-3.5 shrink-0" />
                        <span>{meta.label}</span>
                        {dev !== 'desktop' && hasCustom && (
                          <span
                            className="h-1.5 w-1.5 rounded-full shrink-0"
                            style={{ backgroundColor: portalConfig.accentColor }}
                            title="Imagem personalizada configurada"
                          />
                        )}
                      </button>
                    );
                  })}
                </div>
                <span className="text-[11px] text-slate-500 tabular-nums">
                  Ideal: {DEVICE_META[activeDevice].dimensions}
                </span>
              </div>

              {/* Realistic device preview frame */}
              <div className="bg-slate-50 border border-slate-200 rounded-xl p-3 sm:p-4">
                <div
                  className={`relative rounded-xl overflow-hidden bg-slate-900 mx-auto transition-all ${
                    activeDevice === 'desktop'
                      ? 'w-full aspect-[21/8] min-h-[150px]'
                      : activeDevice === 'tablet'
                      ? 'w-full max-w-[440px] aspect-[16/7] min-h-[160px]'
                      : 'w-full max-w-[260px] aspect-[4/3] min-h-[190px]'
                  }`}
                >
                  <SafeImage
                    src={getPreviewImageForDevice(editing, activeDevice)}
                    alt={`Prévia ${DEVICE_META[activeDevice].label}`}
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-slate-950/85 via-slate-950/35 to-transparent p-3.5 sm:p-4 flex flex-col justify-end">
                    <p
                      className={`font-bold text-white leading-tight ${
                        activeDevice === 'mobile' ? 'text-sm' : 'text-base'
                      }`}
                    >
                      {editing.title || 'Título do banner'}
                    </p>
                    <p className="text-[11px] sm:text-xs text-slate-200 line-clamp-2 mt-1">
                      {editing.description || 'Descrição de destaque'}
                    </p>
                    <div className="mt-2.5">
                      <span className="inline-flex items-center px-2.5 py-1 rounded-md bg-white text-slate-900 text-[11px] font-semibold">
                        {editing.linkLabel || 'Saiba mais'}
                      </span>
                    </div>
                  </div>
                </div>
                <p className="text-[11px] text-slate-500 text-center mt-2.5">
                  {activeDevice !== 'desktop' && !getOwnImageForDevice(editing, activeDevice)
                    ? `Usando a imagem Desktop como padrão. ${DEVICE_META[activeDevice].helper}`
                    : DEVICE_META[activeDevice].helper}
                </p>
              </div>

              {/* Upload & presets for active device */}
              <div className="space-y-2.5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-2">
                    <input
                      ref={fileInputRef}
                      type="file"
                      accept="image/*"
                      onChange={handleFileChange}
                      className="hidden"
                    />
                    <button
                      type="button"
                      onClick={() => fileInputRef.current?.click()}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-300 bg-white text-xs font-semibold text-slate-800 hover:bg-slate-50 transition-colors"
                    >
                      <UploadCloud className="h-3.5 w-3.5" />
                      <span>Enviar imagem ({DEVICE_META[activeDevice].label})</span>
                    </button>

                    {activeDevice !== 'desktop' && getOwnImageForDevice(editing, activeDevice) && (
                      <button
                        type="button"
                        onClick={() => {
                          setImageForDevice(activeDevice, undefined);
                          pushToast(
                            `Versão ${DEVICE_META[activeDevice].label} removida`,
                            'Este dispositivo voltará a usar a imagem padrão.',
                            'info'
                          );
                        }}
                        className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-medium text-slate-600 hover:text-slate-900 hover:bg-slate-100 transition-colors"
                      >
                        <RotateCcw className="h-3.5 w-3.5" />
                        <span>Usar imagem Desktop</span>
                      </button>
                    )}
                  </div>
                </div>

                <div>
                  <p className="text-[11px] font-medium text-slate-500 mb-1.5">
                    Ou selecione uma imagem da biblioteca:
                  </p>
                  <div className="grid grid-cols-3 gap-2">
                    {PRESET_OPTIONS.map((opt) => {
                      const selected = getOwnImageForDevice(editing, activeDevice) === opt.url;
                      return (
                        <button
                          key={opt.label}
                          type="button"
                          onClick={() => setImageForDevice(activeDevice, opt.url)}
                          className={`rounded-lg overflow-hidden aspect-[16/9] border-2 transition-colors ${
                            selected ? 'border-blue-600' : 'border-transparent hover:border-slate-300'
                          }`}
                          title={opt.label}
                        >
                          <SafeImage src={opt.url} alt={opt.label} />
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>
            </div>

            <div className="pt-4 border-t border-slate-100 space-y-4">
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">Título</label>
                <input
                  type="text"
                  value={editing.title}
                  onChange={(e) => setEditing({ ...editing, title: e.target.value })}
                  className="w-full h-9 px-3 rounded-lg border border-slate-300 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">Descrição</label>
                <textarea
                  rows={2}
                  value={editing.description}
                  onChange={(e) => setEditing({ ...editing, description: e.target.value })}
                  className="w-full p-2.5 rounded-lg border border-slate-300 text-sm"
                />
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">Texto do botão</label>
                  <input
                    type="text"
                    value={editing.linkLabel}
                    onChange={(e) => setEditing({ ...editing, linkLabel: e.target.value })}
                    className="w-full h-9 px-3 rounded-lg border border-slate-300 text-xs"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">Destino</label>
                  <select
                    value={editing.targetPage}
                    onChange={(e) => setEditing({ ...editing, targetPage: e.target.value as PortalPage })}
                    className="w-full h-9 px-2.5 rounded-lg border border-slate-300 text-xs bg-white"
                  >
                    <option value="mural">Mural de Comunicação</option>
                    <option value="agenda">Agenda Corporativa</option>
                    <option value="documentos">Central de Documentos</option>
                    <option value="campanhas">Campanhas e Enquetes</option>
                    <option value="sistemas">Central de Sistemas</option>
                  </select>
                </div>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">Início</label>
                  <input
                    type="date"
                    value={editing.startDate}
                    onChange={(e) => setEditing({ ...editing, startDate: e.target.value })}
                    className="w-full h-9 px-2.5 rounded-lg border border-slate-300 text-xs"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">Término</label>
                  <input
                    type="date"
                    value={editing.endDate}
                    onChange={(e) => setEditing({ ...editing, endDate: e.target.value })}
                    className="w-full h-9 px-2.5 rounded-lg border border-slate-300 text-xs"
                  />
                </div>
              </div>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
};
