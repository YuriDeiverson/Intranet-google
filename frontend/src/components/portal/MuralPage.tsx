import React, { useState } from 'react';
import {
  CheckCircle2,
  Heart,
  MessageCircle,
  Paperclip,
  Play,
  Search,
  Send,
  Share2,
} from 'lucide-react';
import { useIntranet } from '../../context/IntranetContext';
import { PostCategory, Publication } from '../../types/intranet';
import { SafeImage } from '../shared/SafeImage';
import { Avatar } from '../shared/Avatar';
import { Modal } from '../shared/Modal';
import { isAudienceVisibleToUser } from '../../utils/audience';
import { EmptySearch } from '../shared/EmptyState';
import { ConfettiBurst } from '../shared/ConfettiBurst';

export const MuralPage: React.FC = () => {
  const {
    publications,
    currentUser,
    canAccessAdmin,
    portalConfig,
    getEmployeeById,
    openEmployeeProfile,
    toggleLikePublication,
    addCommentToPublication,
    confirmReadPublication,
    sharePublication,
  } = useIntranet();

  const [categoryFilter, setCategoryFilter] = useState<'Todas' | PostCategory>('Todas');
  const [sortBy, setSortBy] = useState<'recentes' | 'relevantes'>('recentes');
  const [search, setSearch] = useState('');
  const [activePostId, setActivePostId] = useState<string | null>(null);
  const [commentText, setCommentText] = useState('');
  const [burstId, setBurstId] = useState<string | null>(null);

  const categories: ('Todas' | PostCategory)[] = [
    'Todas',
    'Comunicado Urgente',
    'Comunicado Institucional',
    'Resultados e Metas',
    'Campanha Interna',
    'Vídeo da Diretoria',
    'Evento Corporativo',
  ];

  const visibleMural = publications.filter(
    (p) =>
      p.kind === 'mural' &&
      p.status === 'publicado' &&
      isAudienceVisibleToUser(p.audience, currentUser, canAccessAdmin)
  );

  const publishedMural = visibleMural
    .filter((p) => categoryFilter === 'Todas' || p.category === categoryFilter)
    .filter((p) => {
      const q = search.trim().toLowerCase();
      if (!q) return true;
      return (
        p.title.toLowerCase().includes(q) ||
        p.subtitle.toLowerCase().includes(q) ||
        p.content.toLowerCase().includes(q)
      );
    })
    .sort((a, b) => {
      if (sortBy === 'relevantes') return b.likes + b.views * 0.1 - (a.likes + a.views * 0.1);
      return a.publishedAt < b.publishedAt ? 1 : -1;
    });

  const activePost: Publication | undefined = activePostId
    ? publications.find((p) => p.id === activePostId)
    : undefined;

  const pendingConfirmCount = visibleMural.filter(
    (p) => p.requiresReadConfirmation && !p.confirmedByIds.includes(currentUser.id)
  ).length;

  return (
    <div className="space-y-6">
      <div className="flex flex-col md:flex-row md:items-end justify-end gap-4">
        {pendingConfirmCount > 0 && (
          <span className="text-xs font-semibold text-rose-700 bg-rose-50 border border-rose-200 rounded-lg px-3 py-2 self-start md:self-auto whitespace-nowrap">
            {pendingConfirmCount} aguardando sua confirmação de leitura.
          </span>
        )}

        <div className="flex flex-col sm:flex-row sm:items-center gap-2 w-full sm:w-auto shrink-0">
          <div className="relative w-full sm:w-60">
            <Search className="h-4 w-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Filtrar comunicados..."
              className="h-9 pl-9 pr-3 w-full text-sm bg-white border border-slate-200 rounded-lg focus:outline-none focus:border-blue-600"
            />
          </div>
          <select
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value as 'recentes' | 'relevantes')}
            aria-label="Ordenar comunicados"
            className="h-9 px-3 w-full sm:w-auto text-sm bg-white border border-slate-200 rounded-lg text-slate-700 focus:outline-none focus:border-blue-600"
          >
            <option value="recentes">Mais recentes</option>
            <option value="relevantes">Mais relevantes</option>
          </select>
        </div>
      </div>

      {/* Interactive Category Tabs */}
      <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
        {categories.map((cat) => {
          const active = categoryFilter === cat;
          return (
            <button
              key={cat}
              type="button"
              onClick={() => setCategoryFilter(cat)}
              className={`px-3 py-1.5 rounded-lg text-xs font-medium whitespace-nowrap shrink-0 transition-colors ${
                active
                  ? 'bg-slate-900 text-white'
                  : 'bg-white border border-slate-200 text-slate-600 hover:bg-slate-50 hover:text-slate-900'
              }`}
            >
              {cat}
            </button>
          );
        })}
      </div>

      {/* Publications List */}
      {publishedMural.length === 0 ? (
        <div className="bg-white border border-slate-200 rounded-xl">
          <EmptySearch
            query={search}
            onClear={() => {
              setCategoryFilter('Todas');
              setSearch('');
            }}
          />
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          {publishedMural.map((post, idx) => {
            const author = getEmployeeById(post.authorId);
            const confirmed = post.confirmedByIds.includes(currentUser.id);
            return (
              <article
                key={post.id}
                className="bg-white border border-slate-200 rounded-xl overflow-hidden flex flex-col jrca-subtle-card animate-fade-up"
                style={{ animationDelay: `${Math.min(idx * 50, 300)}ms` }}
              >
                {post.coverImage && (
                  <button
                    type="button"
                    onClick={() => setActivePostId(post.id)}
                    className="relative aspect-[16/9] w-full overflow-hidden bg-slate-100 block text-left group"
                  >
                    <SafeImage
                      src={post.coverImage}
                      alt={post.title}
                      fallbackLabel={post.title}
                      className="w-full h-full object-cover group-hover:scale-[1.02] transition-transform duration-300"
                    />
                    {post.videoDuration && (
                      <div className="absolute inset-0 bg-slate-950/35 flex items-center justify-center">
                        <span className="h-12 w-12 rounded-full bg-white/95 text-slate-900 flex items-center justify-center shadow-lg">
                          <Play className="h-5 w-5 fill-current ml-0.5" />
                        </span>
                        <span className="absolute bottom-3 right-3 px-2 py-0.5 rounded bg-slate-950/80 text-white text-[11px] font-mono tabular-nums">
                          {post.videoDuration}
                        </span>
                      </div>
                    )}
                  </button>
                )}

                <div className="p-5 flex-1 flex flex-col">
                  <div className="flex flex-wrap items-center gap-x-2 text-xs text-slate-500 mb-2">
                    <span
                      className={
                        post.priority === 'urgente'
                          ? 'font-semibold text-rose-700'
                          : 'font-medium text-slate-700'
                      }
                    >
                      {post.category}
                    </span>
                    <span aria-hidden="true">·</span>
                    <span className="tabular-nums">
                      {post.publishedAt.split('-').reverse().join('/')}
                    </span>
                    {post.audience.scope === 'custom' && (
                      <>
                        <span aria-hidden="true">·</span>
                        <span>Segmentado</span>
                      </>
                    )}
                  </div>

                  <button
                    type="button"
                    onClick={() => setActivePostId(post.id)}
                    className="text-left group"
                  >
                    <h2 className="font-display text-lg font-semibold text-slate-900 leading-snug group-hover:text-blue-700 transition-colors">
                      {post.title}
                    </h2>
                  </button>
                  <p className="text-sm text-slate-600 mt-1.5 line-clamp-2 flex-1">
                    {post.subtitle}
                  </p>

                  <div className="mt-4 pt-3.5 border-t border-slate-100 flex items-center justify-between gap-3">
                    <button
                      type="button"
                      onClick={() => author && openEmployeeProfile(author.id)}
                      className="flex items-center gap-2 min-w-0 text-left"
                    >
                      <Avatar employee={author} size="xs" />
                      <span className="text-xs font-medium text-slate-700 truncate">
                        {author?.name}
                      </span>
                      {author?.isInstitutional && (
                        <span className="px-1.5 py-0.5 rounded bg-slate-900 text-white text-[9px] font-semibold shrink-0">
                          Oficial
                        </span>
                      )}
                    </button>

                    <div className="flex items-center gap-3 shrink-0">
                      <button
                        type="button"
                        onClick={() => toggleLikePublication(post.id)}
                        className={`jrca-like-btn text-xs font-medium ${
                          post.likedByMe ? 'text-red-600' : 'text-slate-500'
                        }`}
                      >
                        <Heart className={`h-3.5 w-3.5 ${post.likedByMe ? 'fill-current animate-heart-pop' : ''}`} />
                        <span className="tabular-nums">{post.likes}</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => setActivePostId(post.id)}
                        className="jrca-action-btn text-xs font-medium text-slate-500"
                      >
                        <MessageCircle className="h-3.5 w-3.5" />
                        <span className="tabular-nums">{post.comments.length}</span>
                      </button>
                      {post.requiresReadConfirmation && (
                        <span className="relative inline-flex">
                          {burstId === post.id && <ConfettiBurst />}
                          <button
                            type="button"
                            onClick={() => {
                              confirmReadPublication(post.id);
                              setBurstId(post.id);
                              window.setTimeout(() => setBurstId(null), 1000);
                            }}
                            disabled={confirmed}
                            className={`text-xs font-semibold whitespace-nowrap ${
                              confirmed ? 'text-emerald-700' : 'text-blue-700 hover:underline'
                            }`}
                          >
                            {confirmed ? 'Lido' : 'Confirmar'}
                          </button>
                        </span>
                      )}
                    </div>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}

      {/* Full Announcement Modal */}
      <Modal
        open={!!activePost}
        onClose={() => {
          setActivePostId(null);
          setCommentText('');
        }}
        title={activePost?.title || ''}
        subtitle={
          activePost
            ? `${activePost.category} · Publicado em ${activePost.publishedAt.split('-').reverse().join('/')}`
            : undefined
        }
        maxWidthClass="max-w-2xl"
      >
        {activePost && (
          <div className="space-y-5">
            {activePost.coverImage && (
              <div className="rounded-xl overflow-hidden aspect-[16/9] bg-slate-100 relative">
                <SafeImage src={activePost.coverImage} alt={activePost.title} />
                {activePost.videoDuration && (
                  <div className="absolute inset-0 bg-slate-950/30 flex items-center justify-center">
                    <span className="px-4 py-2 rounded-lg bg-white text-slate-900 text-xs font-semibold inline-flex items-center gap-2 shadow-lg">
                      <Play className="h-3.5 w-3.5 fill-current" />
                      Reproduzir vídeo ({activePost.videoDuration})
                    </span>
                  </div>
                )}
              </div>
            )}

            <div className="flex items-center justify-between gap-4 pb-4 border-b border-slate-100">
              <div className="flex items-center gap-2.5">
                <Avatar employee={getEmployeeById(activePost.authorId)} size="md" />
                <div>
                  <p className="text-sm font-semibold text-slate-900">
                    {getEmployeeById(activePost.authorId)?.name}
                  </p>
                  <p className="text-xs text-slate-500">
                    {getEmployeeById(activePost.authorId)?.role}
                  </p>
                </div>
              </div>
              <div className="text-right text-xs text-slate-500 tabular-nums">
                {activePost.views} visualizações
              </div>
            </div>

            <div className="text-sm text-slate-700 leading-relaxed whitespace-pre-line">
              {activePost.content}
            </div>

            {activePost.attachmentName && (
              <div className="flex items-center justify-between gap-3 p-3 rounded-lg bg-slate-50 border border-slate-200">
                <div className="flex items-center gap-2.5 min-w-0">
                  <Paperclip className="h-4 w-4 text-slate-500 shrink-0" />
                  <span className="text-xs font-medium text-slate-800 truncate">
                    {activePost.attachmentName}
                  </span>
                </div>
                <span className="text-xs font-semibold text-blue-700 whitespace-nowrap shrink-0">
                  Anexo PDF
                </span>
              </div>
            )}

            {/* Action bar */}
            <div className="flex flex-wrap items-center justify-between gap-3 pt-4 border-t border-slate-100">
              <div className="flex items-center gap-4">
                <button
                  type="button"
                  onClick={() => toggleLikePublication(activePost.id)}
                  className={`jrca-like-btn text-xs font-medium ${
                    activePost.likedByMe ? 'text-red-600' : 'text-slate-600'
                  }`}
                >
                  <Heart className={`h-4 w-4 ${activePost.likedByMe ? 'fill-current animate-heart-pop' : ''}`} />
                  <span className="tabular-nums">{activePost.likes} curtidas</span>
                </button>
                <button
                  type="button"
                  onClick={() => sharePublication(activePost.id)}
                  className="jrca-action-btn text-xs font-medium text-slate-600"
                >
                  <Share2 className="h-4 w-4" />
                  <span>Compartilhar</span>
                </button>
              </div>

              {activePost.requiresReadConfirmation && (
                <span className="relative inline-flex">
                  {burstId === activePost.id && <ConfettiBurst />}
                <button
                  type="button"
                  onClick={() => {
                    confirmReadPublication(activePost.id);
                    setBurstId(activePost.id);
                    window.setTimeout(() => setBurstId(null), 1000);
                  }}
                  disabled={activePost.confirmedByIds.includes(currentUser.id)}
                  className={`inline-flex items-center gap-1.5 px-4 py-2 rounded-lg text-xs font-semibold transition-colors ${
                    activePost.confirmedByIds.includes(currentUser.id)
                      ? 'bg-emerald-50 text-emerald-700 border border-emerald-200 cursor-default'
                      : 'text-white hover:opacity-90'
                  }`}
                  style={
                    !activePost.confirmedByIds.includes(currentUser.id)
                      ? { backgroundColor: portalConfig.accentColor }
                      : undefined
                  }
                >
                  <CheckCircle2 className="h-4 w-4" />
                  <span>
                    {activePost.confirmedByIds.includes(currentUser.id)
                      ? 'Leitura confirmada'
                      : 'Confirmar leitura'}
                  </span>
                </button>
                </span>
              )}
            </div>

            {/* Comments */}
            <div className="pt-4 border-t border-slate-100 space-y-3">
              <h3 className="text-sm font-semibold text-slate-900">
                Comentários ({activePost.comments.length})
              </h3>
              <div className="space-y-3">
                {activePost.comments.map((c) => {
                  const cAuthor = getEmployeeById(c.authorId);
                  return (
                    <div key={c.id} className="flex items-start gap-2.5">
                      <Avatar employee={cAuthor} size="sm" />
                      <div className="flex-1 bg-slate-50 rounded-lg px-3.5 py-2.5">
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-xs font-semibold text-slate-900">
                            {cAuthor?.name}
                          </span>
                          <span className="text-[11px] text-slate-400">{c.createdAt}</span>
                        </div>
                        <p className="text-xs text-slate-700 mt-1">{c.text}</p>
                      </div>
                    </div>
                  );
                })}
              </div>
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  if (!commentText.trim()) return;
                  addCommentToPublication(activePost.id, commentText);
                  setCommentText('');
                }}
                className="flex items-center gap-2 pt-2"
              >
                <input
                  type="text"
                  value={commentText}
                  onChange={(e) => setCommentText(e.target.value)}
                  placeholder="Escreva um comentário..."
                  className="flex-1 h-9 px-3 rounded-lg border border-slate-200 text-sm focus:outline-none focus:border-blue-600"
                />
                <button
                  type="submit"
                  className="h-9 px-3.5 rounded-lg text-xs font-semibold text-white inline-flex items-center gap-1.5"
                  style={{ backgroundColor: portalConfig.accentColor }}
                >
                  <Send className="h-3.5 w-3.5" />
                  <span>Enviar</span>
                </button>
              </form>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
};
