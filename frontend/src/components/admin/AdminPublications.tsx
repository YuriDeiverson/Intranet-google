import React, { useState } from 'react';
import {
  Bold,
  CheckCircle2,
  Edit3,
  Eye,
  Italic,
  List,
  Paperclip,
  Plus,
  Search,
  Trash2,
  Video,
  X,
} from 'lucide-react';
import { useIntranet } from '../../context/IntranetContext';
import {
  PostCategory,
  Publication,
  PublicationStatus,
} from '../../types/intranet';
import { GENERATED_IMAGES } from '../../data/mockData';
import { SafeImage } from '../shared/SafeImage';
import { ReadConfirmationsModal } from './ReadConfirmationsModal';
import { AudienceSelector } from '../shared/AudienceSelector';
import { PaginationBar } from '../shared/PaginationBar';
import { PeriodFilter, PeriodSelection, dateInPeriod } from '../shared/PeriodFilter';
import { formatAudienceSummary } from '../../utils/audience';

const STATUS_LABELS: Record<PublicationStatus, { label: string; tone: string }> = {
  rascunho: { label: 'Rascunho', tone: 'text-slate-600' },
  aguardando_aprovacao: { label: 'Aguardando aprovação', tone: 'text-amber-700' },
  agendado: { label: 'Agendado', tone: 'text-sky-700' },
  publicado: { label: 'Publicado', tone: 'text-emerald-700' },
  arquivado: { label: 'Arquivado', tone: 'text-slate-400' },
};

const EMPTY_PUB: Publication = {
  id: '',
  title: '',
  subtitle: '',
  content: '',
  kind: 'mural',
  category: 'Comunicado Institucional',
  authorId: 'emp-1',
  createdAt: '2026-12-22',
  publishedAt: '2026-12-22',
  status: 'publicado',
  priority: 'normal',
  featured: false,
  requiresReadConfirmation: false,
  confirmedByIds: [],
  coverImage: GENERATED_IMAGES.heroAtrium,
  tags: [],
  audience: { scope: 'all', units: [], departments: [], roles: [], shifts: [] },
  likes: 0,
  likedByMe: false,
  shares: 0,
  views: 0,
  comments: [],
};

export const AdminPublications: React.FC = () => {
  const {
    publications,
    employees,
    currentUser,
    isFullAdmin,
    portalConfig,
    getEmployeeById,
    savePublication,
    deletePublication,
    pushToast,
  } = useIntranet();

  const [statusTab, setStatusTab] = useState<'todos' | PublicationStatus>('todos');
  const [search, setSearch] = useState('');
  const [editing, setEditing] = useState<Publication | null>(null);
  const [tagsInput, setTagsInput] = useState('');
  const [readersPostId, setReadersPostId] = useState<string | null>(null);
  const [period, setPeriod] = useState<PeriodSelection | null>(null);
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const readersPost = readersPostId
    ? publications.find((p) => p.id === readersPostId) || null
    : null;

  const filtered = publications
    .filter((p) => p.kind === 'mural')
    .filter((p) => statusTab === 'todos' || p.status === statusTab)
    .filter((p) => {
      const q = search.trim().toLowerCase();
      return !q || p.title.toLowerCase().includes(q) || p.category.toLowerCase().includes(q);
    })
    .filter((p) => dateInPeriod(p.publishedAt || p.createdAt, period));

  const totalPages = Math.max(1, Math.ceil(filtered.length / pageSize));
  const safePage = Math.min(page, totalPages);
  const pagedPublications = filtered.slice((safePage - 1) * pageSize, safePage * pageSize);

  const openEditor = (pub?: Publication) => {
    if (pub) {
      setEditing({
        ...pub,
        audience: {
          ...pub.audience,
          units: [...pub.audience.units],
          departments: [...pub.audience.departments],
          roles: [...pub.audience.roles],
          shifts: [...pub.audience.shifts],
          employeeIds: [...(pub.audience.employeeIds || [])],
        },
      });
      setTagsInput(pub.tags.join(', '));
    } else {
      setEditing({
        ...EMPTY_PUB,
        id: `pub-${Date.now()}`,
        authorId: currentUser.id,
        audience: { scope: 'all', units: [], departments: [], roles: [], shifts: [], employeeIds: [] },
      });
      setTagsInput('');
    }
  };

  const requiresManagerApproval = (pub: Publication) => {
    if (isFullAdmin) return false;
    return (
      pub.priority === 'urgente' ||
      pub.requiresReadConfirmation ||
      (portalConfig.requireApprovalForPosts && pub.audience.scope === 'all')
    );
  };

  const handleSave = (nextStatus?: PublicationStatus) => {
    if (!editing || !editing.title.trim()) return;
    let resolvedStatus = nextStatus || editing.status;
    if (
      (resolvedStatus === 'publicado' || resolvedStatus === 'agendado') &&
      requiresManagerApproval(editing)
    ) {
      resolvedStatus = 'aguardando_aprovacao';
    }
    savePublication({
      ...editing,
      status: resolvedStatus,
      tags: tagsInput
        .split(',')
        .map((t) => t.trim())
        .filter(Boolean),
    });
    setEditing(null);
  };

  if (editing) {
    return (
      <div className="space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h1 className="font-display text-xl font-bold text-slate-900">
              {publications.some((p) => p.id === editing.id) ? 'Editar publicação' : 'Nova publicação'}
            </h1>
            <p className="text-xs text-slate-500 mt-0.5">
              Configure conteúdo, segmentação de público e visualize em tempo real como ficará no portal.
            </p>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setEditing(null)}
              className="px-3.5 py-2 rounded-lg border border-slate-200 bg-white text-xs font-medium text-slate-700 hover:bg-slate-50"
            >
              Cancelar
            </button>
            <button
              type="button"
              onClick={() => handleSave('rascunho')}
              className="px-3.5 py-2 rounded-lg border border-slate-300 bg-white text-xs font-medium text-slate-800 hover:bg-slate-50"
            >
              Salvar rascunho
            </button>
            <button
              type="button"
              onClick={() => handleSave(editing.status === 'agendado' ? 'agendado' : 'publicado')}
              className="px-4 py-2 rounded-lg text-xs font-semibold text-white hover:opacity-90"
              style={{ backgroundColor: portalConfig.accentColor }}
            >
              {requiresManagerApproval(editing)
                ? 'Enviar para aprovação'
                : editing.status === 'agendado'
                ? 'Confirmar agendamento'
                : 'Publicar no portal'}
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
          {/* Editor Column */}
          <div className="xl:col-span-7 bg-white border border-slate-200 rounded-xl p-6 space-y-5">
            <div className="space-y-4">
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">Título</label>
                <input
                  type="text"
                  value={editing.title}
                  onChange={(e) => setEditing({ ...editing, title: e.target.value })}
                  placeholder="Ex.: Nova campanha de saúde e qualidade de vida"
                  className="w-full h-10 px-3 rounded-lg border border-slate-300 text-sm font-medium focus:outline-none focus:border-blue-600"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">Subtítulo / resumo</label>
                <input
                  type="text"
                  value={editing.subtitle}
                  onChange={(e) => setEditing({ ...editing, subtitle: e.target.value })}
                  placeholder="Breve linha de apoio exibida nos cards da página inicial"
                  className="w-full h-9 px-3 rounded-lg border border-slate-300 text-sm focus:outline-none focus:border-blue-600"
                />
              </div>

              <div>
                <div className="flex items-center justify-between mb-1">
                  <label className="text-xs font-medium text-slate-700">Conteúdo formatado</label>
                  <div className="flex items-center gap-1 border border-slate-200 rounded-md px-1.5 py-0.5 bg-slate-50">
                    <button
                      type="button"
                      title="Negrito"
                      onClick={() => setEditing({ ...editing, content: editing.content + ' **destaque** ' })}
                      className="p-1 text-slate-600 hover:text-slate-900"
                    >
                      <Bold className="h-3.5 w-3.5" />
                    </button>
                    <button
                      type="button"
                      title="Itálico"
                      onClick={() => setEditing({ ...editing, content: editing.content + ' _itálico_ ' })}
                      className="p-1 text-slate-600 hover:text-slate-900"
                    >
                      <Italic className="h-3.5 w-3.5" />
                    </button>
                    <button
                      type="button"
                      title="Lista"
                      onClick={() => setEditing({ ...editing, content: editing.content + '\n• Item da lista' })}
                      className="p-1 text-slate-600 hover:text-slate-900"
                    >
                      <List className="h-3.5 w-3.5" />
                    </button>
                    <button
                      type="button"
                      title="Anexo"
                      onClick={() => setEditing({ ...editing, attachmentName: 'Comunicado_Oficial.pdf' })}
                      className="p-1 text-slate-600 hover:text-slate-900"
                    >
                      <Paperclip className="h-3.5 w-3.5" />
                    </button>
                    <button
                      type="button"
                      title="Vídeo"
                      onClick={() => setEditing({ ...editing, videoDuration: '03:45' })}
                      className="p-1 text-slate-600 hover:text-slate-900"
                    >
                      <Video className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
                <textarea
                  rows={7}
                  value={editing.content}
                  onChange={(e) => setEditing({ ...editing, content: e.target.value })}
                  placeholder="Escreva o texto completo do comunicado..."
                  className="w-full p-3 rounded-lg border border-slate-300 text-sm leading-relaxed focus:outline-none focus:border-blue-600"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">Categoria</label>
                  <select
                    value={editing.category}
                    onChange={(e) => setEditing({ ...editing, category: e.target.value as PostCategory })}
                    className="w-full h-9 px-2.5 rounded-lg border border-slate-300 text-xs bg-white"
                  >
                    {portalConfig.categories.map((c) => (
                      <option key={c} value={c}>{c}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">Prioridade</label>
                  <select
                    value={editing.priority}
                    onChange={(e) => setEditing({ ...editing, priority: e.target.value as Publication['priority'] })}
                    className="w-full h-9 px-2.5 rounded-lg border border-slate-300 text-xs bg-white"
                  >
                    <option value="normal">Normal</option>
                    <option value="alta">Alta</option>
                    <option value="urgente">Urgente</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">Agendar / Data</label>
                  <input
                    type="date"
                    value={editing.publishedAt}
                    onChange={(e) =>
                      setEditing({
                        ...editing,
                        publishedAt: e.target.value,
                        status: e.target.value > '2026-12-22' ? 'agendado' : editing.status,
                      })
                    }
                    className="w-full h-9 px-2.5 rounded-lg border border-slate-300 text-xs"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Publicar usando a conta
                </label>
                <select
                  value={editing.authorId}
                  onChange={(e) => setEditing({ ...editing, authorId: e.target.value })}
                  className="w-full h-9 px-2.5 rounded-lg border border-slate-300 text-xs bg-white"
                >
                  <option value={currentUser.id}>
                    Minha conta ({currentUser.name})
                  </option>
                  {employees
                    .filter((e) => e.isInstitutional)
                    .map((acc) => (
                      <option key={acc.id} value={acc.id}>
                        {acc.name} (Conta Institucional)
                      </option>
                    ))}
                </select>
                <p className="text-[11px] text-slate-500 mt-1">
                  Na auditoria ficará registrado qual conta exibiu a publicação e quem realmente a criou.
                </p>
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1.5">Imagem de capa</label>
                <div className="grid grid-cols-3 gap-2">
                  {[
                    { label: 'Volkswagen Maceió', url: GENERATED_IMAGES.heroAtrium },
                    { label: 'Convenção', url: GENERATED_IMAGES.convention },
                    { label: 'Bem-estar', url: GENERATED_IMAGES.wellbeing },
                  ].map((img) => (
                    <button
                      key={img.label}
                      type="button"
                      onClick={() => setEditing({ ...editing, coverImage: img.url })}
                      className={`relative rounded-lg overflow-hidden aspect-[16/9] border-2 transition-colors ${
                        editing.coverImage === img.url ? 'border-blue-600' : 'border-transparent'
                      }`}
                    >
                      <SafeImage src={img.url} alt={img.label} />
                      <span className="absolute bottom-1 left-1 px-1.5 py-0.5 rounded bg-slate-950/75 text-[10px] text-white font-medium">
                        {img.label}
                      </span>
                    </button>
                  ))}
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">Tags (separadas por vírgula)</label>
                  <input
                    type="text"
                    value={tagsInput}
                    onChange={(e) => setTagsInput(e.target.value)}
                    placeholder="Recesso, Benefícios, 2027"
                    className="w-full h-9 px-3 rounded-lg border border-slate-300 text-xs"
                  />
                </div>
                <div className="flex flex-col justify-end gap-2 pb-1">
                  <label className="inline-flex items-center gap-2 text-xs text-slate-700 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={editing.featured}
                      onChange={(e) => setEditing({ ...editing, featured: e.target.checked })}
                      className="rounded border-slate-300"
                    />
                    <span>Destacar na página inicial</span>
                  </label>
                  <label className="inline-flex items-center gap-2 text-xs text-slate-700 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={editing.requiresReadConfirmation}
                      onChange={(e) => setEditing({ ...editing, requiresReadConfirmation: e.target.checked })}
                      className="rounded border-slate-300"
                    />
                    <span>Exigir confirmação de leitura</span>
                  </label>
                </div>
              </div>

              {/* Segmentation */}
              <div className="pt-4 border-t border-slate-200">
                <AudienceSelector
                  value={editing.audience}
                  onChange={(next) => setEditing({ ...editing, audience: next })}
                  units={portalConfig.units}
                  departments={portalConfig.departments}
                  employees={employees}
                />
              </div>
            </div>
          </div>

          {/* Live Portal Preview */}
          <div className="xl:col-span-5 xl:sticky xl:top-20 space-y-3">
            <div className="flex items-center gap-2 text-xs font-medium text-slate-500">
              <Eye className="h-3.5 w-3.5" />
              <span>Pré-visualização no portal</span>
            </div>
            <article className="bg-white border border-slate-200 rounded-xl overflow-hidden shadow-xs">
              {editing.coverImage && (
                <div className="aspect-[16/9] w-full bg-slate-100 relative">
                  <SafeImage src={editing.coverImage} alt="Prévia" />
                  {editing.videoDuration && (
                    <span className="absolute bottom-2 right-2 px-2 py-0.5 rounded bg-slate-950/80 text-white text-[10px] font-mono">
                      Vídeo · {editing.videoDuration}
                    </span>
                  )}
                </div>
              )}
              <div className="p-5 space-y-2.5">
                <div className="flex flex-wrap items-center gap-x-2 text-xs text-slate-500">
                  <span className={editing.priority === 'urgente' ? 'font-semibold text-rose-700' : 'font-medium text-slate-700'}>
                    {editing.category}
                  </span>
                  <span>·</span>
                  <span className="tabular-nums">{editing.publishedAt.split('-').reverse().join('/')}</span>
                  {editing.audience.scope === 'custom' && (
                    <>
                      <span>·</span>
                      <span>Público segmentado</span>
                    </>
                  )}
                </div>
                <h2 className="font-display text-lg font-bold text-slate-900 leading-snug">
                  {editing.title || 'Título da publicação'}
                </h2>
                <p className="text-sm text-slate-600">
                  {editing.subtitle || 'O resumo aparecerá nos destaques da página inicial.'}
                </p>
                <div className="pt-3 border-t border-slate-100 text-xs text-slate-700 whitespace-pre-line line-clamp-6">
                  {editing.content || 'Comece a escrever o conteúdo para visualizar a diagramação.'}
                </div>
                {editing.requiresReadConfirmation && (
                  <div className="pt-2">
                    <span
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-[11px] font-semibold text-white"
                      style={{ backgroundColor: portalConfig.accentColor }}
                    >
                      <CheckCircle2 className="h-3.5 w-3.5" />
                      Confirmar leitura
                    </span>
                  </div>
                )}
              </div>
            </article>
            {editing.attachmentName && (
              <div className="flex items-center justify-between px-3.5 py-2 rounded-lg bg-white border border-slate-200 text-xs text-slate-700">
                <span className="inline-flex items-center gap-2 truncate">
                  <Paperclip className="h-3.5 w-3.5 text-slate-400" />
                  {editing.attachmentName}
                </span>
                <button
                  type="button"
                  onClick={() => setEditing({ ...editing, attachmentName: undefined })}
                  className="text-slate-400 hover:text-slate-700"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              </div>
            )}
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-bold text-slate-900 tracking-tight">
            Gerenciamento de publicações
          </h1>
          <p className="text-sm text-slate-600 mt-1">
            Crie, revise, agende e segmente todos os comunicados exibidos no mural.
          </p>
        </div>
        <button
          type="button"
          onClick={() => openEditor()}
          className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg text-xs font-semibold text-white whitespace-nowrap shrink-0"
          style={{ backgroundColor: portalConfig.accentColor }}
        >
          <Plus className="h-3.5 w-3.5" />
          <span>Nova publicação</span>
        </button>
      </div>

      {/* Filters */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
        <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
          {(['todos', 'publicado', 'aguardando_aprovacao', 'agendado', 'rascunho', 'arquivado'] as const).map((st) => (
            <button
              key={st}
              type="button"
              onClick={() => setStatusTab(st)}
              className={`px-3 py-1.5 rounded-lg text-xs font-medium whitespace-nowrap shrink-0 transition-colors ${
                statusTab === st
                  ? 'bg-slate-900 text-white'
                  : 'bg-white border border-slate-200 text-slate-600 hover:bg-slate-50'
              }`}
            >
              {st === 'todos' ? 'Todos' : STATUS_LABELS[st].label}
            </button>
          ))}
        </div>
        <div className="flex flex-wrap items-center gap-2 w-full md:w-auto">
          <div className="relative flex-1 md:flex-initial md:w-64">
            <Search className="h-4 w-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="search"
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setPage(1);
              }}
              placeholder="Buscar publicação..."
              className="w-full h-9 pl-9 pr-3 rounded-lg bg-white border border-slate-200 text-sm focus:outline-none focus:border-blue-600"
            />
          </div>
          <PeriodFilter
            value={period}
            onChange={(v) => {
              setPeriod(v);
              setPage(1);
            }}
            allowAll={true}
          />
        </div>
      </div>

      {/* Table */}
      <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50 text-xs font-medium text-slate-500">
                <th className="py-3 px-4">Título</th>
                <th className="py-3 px-4">Categoria</th>
                <th className="py-3 px-4">Autor</th>
                <th className="py-3 px-4">Publicação</th>
                <th className="py-3 px-4">Público</th>
                <th className="py-3 px-4">Status</th>
                <th className="py-3 px-4 text-right">Ações</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-sm">
              {pagedPublications.map((pub) => {
                const author = getEmployeeById(pub.authorId);
                const statusMeta = STATUS_LABELS[pub.status];
                return (
                  <tr key={pub.id} className="hover:bg-slate-50">
                    <td className="py-3 px-4 font-medium text-slate-900 max-w-xs truncate">
                      {pub.title}
                    </td>
                    <td className="py-3 px-4 text-xs text-slate-600 whitespace-nowrap">
                      {pub.category}
                    </td>
                    <td className="py-3 px-4 text-xs text-slate-700 whitespace-nowrap">
                      <p className="font-medium">{author?.name}</p>
                      {pub.createdById && pub.createdById !== pub.authorId && (
                        <p className="text-[10px] text-slate-400">
                          por {getEmployeeById(pub.createdById)?.name}
                        </p>
                      )}
                    </td>
                    <td className="py-3 px-4 text-xs text-slate-600 tabular-nums whitespace-nowrap">
                      {pub.publishedAt ? pub.publishedAt.split('-').reverse().join('/') : '—'}
                    </td>
                    <td
                      className="py-3 px-4 text-xs text-slate-600 max-w-[200px] truncate"
                      title={formatAudienceSummary(pub.audience, employees)}
                    >
                      <span
                        className={
                          pub.audience.scope === 'custom'
                            ? pub.audience.employeeIds?.length
                              ? 'font-semibold text-red-700'
                              : 'font-medium text-blue-700'
                            : 'text-slate-500'
                        }
                      >
                        {formatAudienceSummary(pub.audience, employees)}
                      </span>
                    </td>
                    <td className={`py-3 px-4 text-xs font-semibold whitespace-nowrap ${statusMeta.tone}`}>
                      {statusMeta.label}
                    </td>
                    <td className="py-3 px-4 text-right whitespace-nowrap">
                      <div className="inline-flex items-center gap-1">
                        {pub.requiresReadConfirmation && pub.status === 'publicado' && (
                          <button
                            type="button"
                            onClick={() => setReadersPostId(pub.id)}
                            title="Ver quem confirmou leitura"
                            className="inline-flex items-center gap-1 px-2 py-1 rounded text-[11px] font-semibold text-blue-700 hover:bg-blue-50 tabular-nums"
                          >
                            <CheckCircle2 className="h-3.5 w-3.5" />
                            <span>{pub.confirmedByIds.length}</span>
                          </button>
                        )}
                        {pub.status === 'aguardando_aprovacao' && isFullAdmin && (
                          <>
                            <button
                              type="button"
                              onClick={() => savePublication({ ...pub, status: 'publicado', publishedAt: '2026-12-22' })}
                              className="px-2 py-1 rounded text-[11px] font-semibold text-emerald-700 hover:bg-emerald-50"
                            >
                              Aprovar
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                savePublication({ ...pub, status: 'rascunho' });
                                pushToast('Publicação devolvida', 'Retornada para rascunho.', 'warning');
                              }}
                              className="px-2 py-1 rounded text-[11px] font-medium text-slate-600 hover:bg-slate-100"
                            >
                              Devolver
                            </button>
                          </>
                        )}
                        {(pub.kind !== 'social' || pub.authorId === currentUser.id) && (
                          <button
                            type="button"
                            onClick={() => openEditor(pub)}
                            aria-label="Editar publicação"
                            className="p-1.5 rounded text-slate-500 hover:text-slate-900 hover:bg-slate-100"
                          >
                            <Edit3 className="h-4 w-4" />
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => deletePublication(pub.id)}
                          aria-label="Excluir publicação"
                          className="p-1.5 rounded text-slate-400 hover:text-rose-700 hover:bg-rose-50"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      <PaginationBar
        currentPage={safePage}
        totalItems={filtered.length}
        pageSize={pageSize}
        onPageChange={setPage}
        onPageSizeChange={(size) => {
          setPageSize(size);
          setPage(1);
        }}
        pageSizeOptions={[10, 25, 50]}
      />

      <ReadConfirmationsModal
        open={!!readersPost}
        onClose={() => setReadersPostId(null)}
        title={readersPost?.title || ''}
        subtitle={
          readersPost
            ? `${readersPost.category} · Publicado em ${readersPost.publishedAt.split('-').reverse().join('/')}`
            : undefined
        }
        confirmedByIds={readersPost?.confirmedByIds || []}
      />
    </div>
  );
};
