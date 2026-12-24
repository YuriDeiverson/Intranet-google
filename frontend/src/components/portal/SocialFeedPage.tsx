import React, { useMemo, useRef, useState } from 'react';
import {
  Award,
  Camera,
  Check,
  Crown,
  EyeOff,
  Hash,
  Heart,
  Image as ImageIcon,
  MessageCircle,
  PartyPopper,
  Pencil,
  Plus,
  Send,
  Share2,
  Trash2,
  Trophy,
  UserPlus,
  X,
} from 'lucide-react';
import { useIntranet } from '../../context/IntranetContext';
import { Employee, FeedTopic, Publication, ReactionType, SocialPostType } from '../../types/intranet';
import { GENERATED_IMAGES } from '../../data/mockData';
import {
  RANKING_CRITERIA_LABELS,
  getContestEntries,
} from '../../utils/contest';
import { Avatar } from '../shared/Avatar';
import { SafeImage } from '../shared/SafeImage';
import { Modal } from '../shared/Modal';
import { MentionText } from '../shared/MentionText';
import { resolveTopicHex } from '../../utils/topicColor';
import { EmptyState } from '../shared/EmptyState';
import { SkeletonCard } from '../shared/Skeleton';

const REACTION_OPTIONS: { id: ReactionType; emoji: string; label: string; activeClass: string }[] = [
  { id: 'like', emoji: '❤️', label: 'Curtir', activeClass: 'bg-rose-50 text-rose-700 border-rose-200' },
  { id: 'aplausos', emoji: '👏', label: 'Aplausos', activeClass: 'bg-amber-50 text-amber-800 border-amber-200' },
  { id: 'fogo', emoji: '🔥', label: 'Incrível', activeClass: 'bg-orange-50 text-orange-800 border-orange-200' },
  { id: 'festa', emoji: '🎉', label: 'Parabéns', activeClass: 'bg-emerald-50 text-emerald-800 border-emerald-200' },
];

const TYPE_META: Record<
  SocialPostType,
  { label: string; icon: React.ComponentType<{ className?: string }>; tone: string }
> = {
  comum: { label: 'Publicação', icon: MessageCircle, tone: 'text-slate-600' },
  reconhecimento: { label: 'Reconhecimento', icon: Award, tone: 'text-blue-700' },
  boas_vindas: { label: 'Boas-vindas', icon: UserPlus, tone: 'text-emerald-700' },
  conquista: { label: 'Conquista', icon: Trophy, tone: 'text-amber-700' },
  concurso: { label: 'Concurso', icon: PartyPopper, tone: 'text-red-600' },
  institucional: { label: 'Institucional', icon: MessageCircle, tone: 'text-slate-900' },
};


const formatPostTimestamp = (iso: string) => {
  const d = new Date(`${iso}T12:00:00`);
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const diffDays = Math.round((today.getTime() - d.getTime()) / 86400000);
  if (diffDays <= 0) return 'Hoje';
  if (diffDays === 1) return 'Ontem';
  if (diffDays < 7) {
    return d.toLocaleDateString('pt-BR', { weekday: 'long' });
  }
  return d.toLocaleDateString('pt-BR');
};

const DEMO_PHOTOS = [
  { label: 'Fantasia Piloto', url: GENERATED_IMAGES.carnavalPiloto },
  { label: 'Bloco VW Maceió', url: GENERATED_IMAGES.carnavalBloco },
  { label: 'Rock Anos 80', url: GENERATED_IMAGES.carnavalRock },
  { label: 'Entrega BYD', url: GENERATED_IMAGES.entregaEv },
  { label: 'Showroom JRCA', url: GENERATED_IMAGES.heroAtrium },
];

export const SocialFeedPage: React.FC = () => {
  const {
    publications,
    employees,
    campaigns,
    currentUser,
    canAccessAdmin,
    portalConfig,
    activeSocialHashtag,
    setActiveSocialHashtag,
    setPortalPage,
    getEmployeeById,
    openEmployeeProfile,
    savePublication,
    deletePublication,
    toggleLikePublication,
    reactToPublication,
    addCommentToPublication,
    sharePublication,
    voteInCampaign,
    addFeedTopic,
    registerHashtags,
  } = useIntranet();

  const [editingPost, setEditingPost] = useState<Publication | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<Publication | null>(null);
  const [topicModalOpen, setTopicModalOpen] = useState(false);
  const [newTopic, setNewTopic] = useState({
    label: '',
    hashtag: '',
    description: '',
    color: '#1d4ed8',
  });
  const [composerText, setComposerText] = useState('');
  const [recognizedId, setRecognizedId] = useState('');
  const [hashQuery, setHashQuery] = useState<string | null>(null);
  const [conflictNotice, setConflictNotice] = useState<string | null>(null);
  const [attachImage, setAttachImage] = useState<string | null>(null);
  const [showDemoGallery, setShowDemoGallery] = useState(false);
  const [expandedComments, setExpandedComments] = useState<Record<string, boolean>>({});
  const [expandedPosts, setExpandedPosts] = useState<Record<string, boolean>>({});
  const [commentDrafts, setCommentDrafts] = useState<Record<string, string>>({});
  const [poppedPostId, setPoppedPostId] = useState<string | null>(null);
  const [reactionPickerPostId, setReactionPickerPostId] = useState<string | null>(null);
  const [hoveredReactionId, setHoveredReactionId] = useState<string | null>(null);
  const [feedReady, setFeedReady] = useState(false);
  React.useEffect(() => {
    const t = setTimeout(() => setFeedReady(true), 500);
    return () => clearTimeout(t);
  }, []);

  const [rankingUnitFilter, setRankingUnitFilter] = useState<string>('Todas');

  // @mention autocomplete state for composer
  const [mentionQuery, setMentionQuery] = useState<string | null>(null);
  // @mention autocomplete state for comment input
  const [commentMentionTarget, setCommentMentionTarget] = useState<{ postId: string; query: string } | null>(null);

  const fileInputRef = useRef<HTMLInputElement>(null);

  const activeTopics = useMemo(
    () => (portalConfig.feedTopics || []).filter((t) => t.active),
    [portalConfig.feedTopics]
  );

  // Extract active featured contest leaderboard using shared ranking engine
  const activeContest =
    campaigns.find(
      (c) => c.contestHashtag && c.featured !== false && (c.status === 'ativa' || c.winnerEmployeeId)
    ) || campaigns.find((c) => c.contestHashtag && c.status === 'ativa');
  const contestTagLower = activeContest?.contestHashtag?.toLowerCase() || '';

  const contestLeaderboard = useMemo(() => {
    const entries = getContestEntries(activeContest, publications);
    const filteredEntries =
      rankingUnitFilter === 'Todas'
        ? entries
        : entries.filter((item) => getEmployeeById(item.post.authorId)?.unit === rankingUnitFilter);
    return filteredEntries.slice(0, 5);
  }, [activeContest, publications, rankingUnitFilter, getEmployeeById]);

  const activePoll = campaigns.find((c) => c.kind === 'enquete' && c.status === 'ativa' && c.options);

  const socialPosts = useMemo(() => {
    return publications
      .filter((p) => p.kind === 'social' && p.status === 'publicado')
      .filter((p) => {
        if (!activeSocialHashtag) return true;
        const needle = activeSocialHashtag.toLowerCase();
        return (
          p.content.toLowerCase().includes(needle) ||
          p.tags.some((t) => t.toLowerCase() === needle)
        );
      })
      .sort((a, b) => (a.publishedAt < b.publishedAt ? 1 : -1));
  }, [publications, activeSocialHashtag]);

  const mentionSuggestions = useMemo(() => {
    if (mentionQuery === null) return [];
    const q = mentionQuery.toLowerCase().trim();
    const list = employees.filter((e) => e.active && e.id !== currentUser.id);
    if (!q) return list.slice(0, 6);
    return list
      .filter((e) => e.name.toLowerCase().includes(q) || e.unit.toLowerCase().includes(q))
      .slice(0, 6);
  }, [mentionQuery, employees, currentUser.id]);

  const commentMentionSuggestions = useMemo(() => {
    if (!commentMentionTarget) return [];
    const q = commentMentionTarget.query.toLowerCase().trim();
    const list = employees.filter((e) => e.active && e.id !== currentUser.id);
    if (!q) return list.slice(0, 5);
    return list.filter((e) => e.name.toLowerCase().includes(q)).slice(0, 5);
  }, [commentMentionTarget, employees, currentUser.id]);

  // Detect employees already @mentioned inside composer text so user cannot @mention one colleague AND highlight another
  const mentionedEmployeesInComposer = useMemo(() => {
    if (!composerText.includes('@')) return [] as Employee[];
    const lower = composerText.toLowerCase();
    return employees.filter((e) => {
      if (!e.active) return false;
      const firstTwo = e.name.split(' ').slice(0, 2).join(' ').toLowerCase();
      return lower.includes(`@${firstTwo}`) || lower.includes(`@${e.name.toLowerCase()}`);
    });
  }, [composerText, employees]);

  const primaryMentionedEmployee = mentionedEmployeesInComposer[0] || null;
  const recognizedEmployeeObj = recognizedId ? getEmployeeById(recognizedId) : undefined;

  const handleComposerChange = (val: string) => {
    setComposerText(val);
    setConflictNotice(null);
    const mentionMatch = val.match(/@([A-Za-zÀ-ÿ\s]{0,20})$/);
    if (mentionMatch && portalConfig.allowFeedMentions) {
      setMentionQuery(mentionMatch[1]);
      setHashQuery(null);
      return;
    }
    setMentionQuery(null);
    const hashMatch = val.match(/(?:^|\s)#([A-Za-z0-9À-ÿ_]*)$/);
    setHashQuery(hashMatch ? hashMatch[1] : null);
  };

  const hashSuggestions = useMemo(() => {
    if (hashQuery === null) return [] as FeedTopic[];
    const q = hashQuery.toLowerCase().trim();
    const list = activeTopics.filter((t) => t.active);
    if (!q) return list.slice(0, 6);
    return list
      .filter(
        (t) =>
          t.hashtag.toLowerCase().includes(q) ||
          t.label.toLowerCase().includes(q)
      )
      .slice(0, 6);
  }, [hashQuery, activeTopics]);

  const insertComposerHashtag = (topic: FeedTopic) => {
    const replaced = composerText.replace(
      /#([A-Za-z0-9À-ÿ_]*)$/,
      `${topic.hashtag} `
    );
    setComposerText(replaced);
    setHashQuery(null);
  };

  const insertComposerMention = (emp: Employee) => {
    if (recognizedId && recognizedId !== emp.id) {
      setConflictNotice(
        `Você já destacou ${recognizedEmployeeObj?.name || 'um colega'}. Remova o destaque antes de marcar outra pessoa com @.`
      );
      setMentionQuery(null);
      return;
    }
    const firstTwo = emp.name.split(' ').slice(0, 2).join(' ');
    const replaced = composerText.replace(/@([A-Za-zÀ-ÿ\s]{0,20})$/, `@${firstTwo} `);
    setComposerText(replaced);
    setConflictNotice(null);
    setMentionQuery(null);
  };

  const handleCommentChange = (postId: string, val: string) => {
    setCommentDrafts((prev) => ({ ...prev, [postId]: val }));
    const match = val.match(/@([A-Za-zÀ-ÿ\s]{0,20})$/);
    if (match && portalConfig.allowFeedMentions) {
      setCommentMentionTarget({ postId, query: match[1] });
    } else {
      setCommentMentionTarget(null);
    }
  };

  const insertCommentMention = (postId: string, emp: Employee) => {
    const firstTwo = emp.name.split(' ').slice(0, 2).join(' ');
    const cur = commentDrafts[postId] || '';
    const replaced = cur.replace(/@([A-Za-zÀ-ÿ\s]{0,20})$/, `@${firstTwo} `);
    setCommentDrafts((prev) => ({ ...prev, [postId]: replaced }));
    setCommentMentionTarget(null);
  };

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setAttachImage(reader.result);
        setShowDemoGallery(false);
      }
    };
    reader.readAsDataURL(file);
  };

  const handleLikeWithPop = (postId: string) => {
    toggleLikePublication(postId);
    setPoppedPostId(postId);
    window.setTimeout(() => setPoppedPostId((cur) => (cur === postId ? null : cur)), 360);
  };

  const handleReactWithPop = (postId: string, reaction: ReactionType) => {
    reactToPublication(postId, reaction);
    setReactionPickerPostId(null);
    setPoppedPostId(postId);
    window.setTimeout(() => setPoppedPostId((cur) => (cur === postId ? null : cur)), 360);
  };

  const handlePublish = (e: React.FormEvent) => {
    e.preventDefault();
    if (!composerText.trim()) return;
    const foundTags = Array.from(composerText.matchAll(/#[A-Za-z0-9À-ÿ_]+/g)).map((m) => m[0]);
    const matchedTopic = activeTopics.find((t) =>
      foundTags.some((tag) => tag.toLowerCase() === t.hashtag.toLowerCase())
    );
    const isContest = Boolean(
      contestTagLower && foundTags.some((t) => t.toLowerCase() === contestTagLower)
    );

    // Tipo detectado automaticamente: concurso pela hashtag oficial,
    // reconhecimento quando há @menção, caso contrário publicação comum.
    const mentioned = mentionedEmployeesInComposer;
    const safeRecognizedId = recognizedId || mentioned[0]?.id || undefined;
    const detectedType: SocialPostType = isContest
      ? 'concurso'
      : safeRecognizedId
      ? 'reconhecimento'
      : 'comum';

    savePublication({
      id: `soc-${Date.now()}`,
      title: matchedTopic?.label || TYPE_META[detectedType].label,
      subtitle: '',
      content: composerText.trim(),
      kind: 'social',
      category: isContest ? 'Campanha Interna' : 'Destaque da Semana',
      socialType: detectedType,
      topicId: matchedTopic?.id,
      authorId: currentUser.id,
      recognizedEmployeeId: safeRecognizedId,
      createdAt: new Date().toISOString().slice(0, 10),
      publishedAt: new Date().toISOString().slice(0, 10),
      status: 'publicado',
      priority: 'normal',
      featured: false,
      requiresReadConfirmation: false,
      confirmedByIds: [],
      coverImage: attachImage || undefined,
      tags: foundTags,
      audience: { scope: 'all', units: [], departments: [], roles: [], shifts: [] },
      likes: 0,
      likedByMe: false,
      shares: 0,
      views: 1,
      comments: [],
    });

    registerHashtags(foundTags);
    setComposerText('');
    setRecognizedId('');
    setConflictNotice(null);
    setAttachImage(null);
    setMentionQuery(null);
    setHashQuery(null);
  };

  return (
    <div className="space-y-6">
      {activeSocialHashtag && (
        <div className="flex justify-end">
          <button
            type="button"
            onClick={() => setActiveSocialHashtag(null)}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-800 text-white text-xs font-semibold hover:bg-slate-900 border border-slate-700 transition-colors"
          >
            <Hash className="h-3.5 w-3.5 text-slate-300" />
            <span>Filtrando: {activeSocialHashtag}</span>
            <X className="h-3.5 w-3.5 ml-0.5 text-slate-300" />
          </button>
        </div>
      )}

      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
        {/* Main Feed Stream */}
        <div className="xl:col-span-8 space-y-5 min-w-0">
          {/* Composer */}
          {portalConfig.allowEmployeeSocialPosts && (
            <form
              onSubmit={handlePublish}
              className="bg-white border border-slate-200 rounded-2xl shadow-sm"
            >
              <div className="p-5 space-y-4">
              <div className="flex items-start gap-3">
                <div className="flex-1 min-w-0 relative">
                  <textarea
                    rows={5}
                    value={composerText}
                    onChange={(e) => handleComposerChange(e.target.value)}
                    placeholder="Compartilhe uma conquista, foto ou agradecimento... Digite @ para mencionar alguém ou # para usar um tópico."
                    className="w-full resize-none rounded-xl bg-slate-50 border border-slate-200 p-3.5 text-sm text-slate-900 placeholder:text-slate-500 focus:outline-none focus:bg-white focus:border-blue-600 focus:ring-2 focus:ring-blue-600/15 transition-all"
                  />

                  {/* Live @mention autocomplete dropdown */}
                  {mentionQuery !== null && mentionSuggestions.length > 0 && (
                    <div className="absolute left-0 right-0 sm:w-80 top-full mt-1 bg-white border border-slate-200 rounded-xl shadow-xl z-30 overflow-hidden animate-pop-in">
                      <p className="px-3 py-1.5 text-[11px] font-semibold text-white bg-slate-950">
                        Mencionar colaborador
                      </p>
                      <div className="divide-y divide-slate-100 max-h-56 overflow-y-auto">
                        {mentionSuggestions.map((emp) => {
                          const blockedByRecognized = Boolean(recognizedId && recognizedId !== emp.id);
                          return (
                            <button
                              key={emp.id}
                              type="button"
                              disabled={blockedByRecognized}
                              onClick={() => insertComposerMention(emp)}
                              className={`w-full px-3 py-2 flex items-center gap-2.5 text-left transition-colors ${
                                blockedByRecognized
                                  ? 'opacity-45 cursor-not-allowed bg-slate-50'
                                  : 'hover:bg-blue-50'
                              }`}
                            >
                              <Avatar employee={emp} size="xs" />
                              <div className="min-w-0">
                                <p className="text-xs font-semibold text-slate-900 truncate">{emp.name}</p>
                                <p className="text-[11px] text-slate-500 truncate">
                                  {blockedByRecognized
                                    ? 'Remova o destaque para marcar outro colega'
                                    : `${emp.role} · ${emp.unit.split(' — ')[0]}`}
                                </p>
                              </div>
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  )}

                  {/* Live #hashtag autocomplete dropdown */}
                  {hashQuery !== null && hashSuggestions.length > 0 && (
                    <div className="absolute left-0 right-0 sm:w-80 top-full mt-1 bg-white border border-slate-200 rounded-xl shadow-xl z-30 overflow-hidden animate-pop-in">
                      <p className="px-3 py-1.5 text-[11px] font-semibold text-white bg-slate-950">
                        Tópicos e hashtags
                      </p>
                      <div className="divide-y divide-slate-100 max-h-56 overflow-y-auto">
                        {hashSuggestions.map((topic) => (
                          <button
                            key={topic.id}
                            type="button"
                            onClick={() => insertComposerHashtag(topic)}
                            className="w-full px-3 py-2 flex items-center gap-2.5 text-left hover:bg-blue-50 transition-colors"
                          >
                            <Hash className="h-3.5 w-3.5 shrink-0" style={{ color: resolveTopicHex(topic.color) }} />
                            <div className="min-w-0">
                              <p className="text-xs font-semibold text-slate-900 truncate">{topic.hashtag}</p>
                              <p className="text-[11px] text-slate-500 truncate">{topic.label}</p>
                            </div>
                          </button>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              </div>

              {conflictNotice && (
                <div className="p-2.5 rounded-lg bg-amber-50 border border-amber-200 text-[11px] font-medium text-amber-900 flex items-center justify-between gap-2">
                  <span>{conflictNotice}</span>
                  <button
                    type="button"
                    onClick={() => setConflictNotice(null)}
                    className="text-amber-700 hover:text-amber-950 shrink-0"
                  >
                    <X className="h-3.5 w-3.5" />
                  </button>
                </div>
              )}

              {showDemoGallery && (
                <div className="p-3 rounded-xl bg-slate-50 border border-slate-200 space-y-2 animate-pop-in">
                  <div className="flex items-center justify-between">
                    <p className="text-xs font-semibold text-slate-800">
                      Galeria rápida para demonstração
                    </p>
                    <button
                      type="button"
                      onClick={() => setShowDemoGallery(false)}
                      className="text-slate-400 hover:text-slate-700"
                    >
                      <X className="h-4 w-4" />
                    </button>
                  </div>
                  <div className="grid grid-cols-3 sm:grid-cols-5 gap-2">
                    {DEMO_PHOTOS.map((img) => (
                      <button
                        key={img.label}
                        type="button"
                        onClick={() => {
                          setAttachImage(img.url);
                          setShowDemoGallery(false);
                        }}
                        className="group relative aspect-[4/3] rounded-lg overflow-hidden border border-slate-200 hover:border-blue-600 transition-colors"
                      >
                        <SafeImage src={img.url} alt={img.label} />
                        <span className="absolute inset-x-0 bottom-0 bg-slate-950/75 text-white text-[10px] py-0.5 truncate px-1">
                          {img.label}
                        </span>
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {attachImage && (
                <div className="relative rounded-xl overflow-hidden aspect-[16/8] max-h-60 bg-slate-100 animate-pop-in">
                  <SafeImage src={attachImage} alt="Prévia da imagem anexada" />
                  <button
                    type="button"
                    onClick={() => setAttachImage(null)}
                    className="absolute top-2 right-2 px-2.5 py-1 rounded-lg bg-slate-950/80 text-white text-[11px] font-semibold hover:bg-red-600 transition-colors"
                  >
                    Remover
                  </button>
                </div>
              )}

              <div className="flex flex-wrap items-center justify-between gap-3 pt-3 border-t border-slate-100">
                <div className="flex flex-wrap items-center gap-1.5">
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept="image/*"
                    onChange={handleFileUpload}
                    className="hidden"
                  />
                  <button
                    type="button"
                    onClick={() => fileInputRef.current?.click()}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-blue-50 text-blue-700 hover:bg-blue-100 text-xs font-semibold transition-colors"
                  >
                    <Camera className="h-3.5 w-3.5" />
                    <span>Enviar foto</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setShowDemoGallery((v) => !v)}
                    className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-medium text-slate-600 hover:bg-slate-100 transition-colors"
                  >
                    <ImageIcon className="h-3.5 w-3.5" />
                    <span>Galeria</span>
                  </button>
                </div>

                <button
                  type="submit"
                  disabled={!composerText.trim()}
                  className="px-4 py-2 rounded-lg text-xs font-semibold text-white inline-flex items-center gap-1.5 disabled:opacity-40 transition-all hover:brightness-110 active:scale-[0.98] whitespace-nowrap shrink-0 shadow-xs"
                  style={{
                    background: `linear-gradient(135deg, ${portalConfig.accentColor} 0%, #0f172a 100%)`,
                  }}
                >
                  <Send className="h-3.5 w-3.5" />
                  <span>Publicar</span>
                </button>
              </div>
              </div>
            </form>
          )}

          {/* Posts */}
          <div className="space-y-4">
            {!feedReady ? (
              <div className="space-y-4">
                <SkeletonCard />
                <SkeletonCard />
              </div>
            ) : socialPosts.length === 0 ? (
              <div className="bg-white border border-slate-200 rounded-2xl">
                <EmptyState
                  icon={Share2}
                  title="Nenhuma publicação encontrada"
                  description="Seja o primeiro a postar com este filtro ou hashtag!"
                />
              </div>
            ) : (
              socialPosts.map((post, idx) => {
                const author = getEmployeeById(post.authorId);
                const recognized = post.recognizedEmployeeId
                  ? getEmployeeById(post.recognizedEmployeeId)
                  : undefined;
                const meta = TYPE_META[post.socialType || 'comum'];
                const TypeIcon = meta.icon;
                const showComments = expandedComments[post.id] || post.comments.length > 0;
                const isContestEntry =
                  post.socialType === 'concurso' ||
                  (contestTagLower && post.content.toLowerCase().includes(contestTagLower));
                const isPopped = poppedPostId === post.id;

                return (
                  <article
                    key={post.id}
                    className={`bg-white border rounded-2xl p-5 space-y-4 jrca-subtle-card animate-fade-up ${
                      isContestEntry ? 'border-slate-300' : 'border-slate-200'
                    }`}
                    style={{ animationDelay: `${Math.min(idx * 40, 200)}ms` }}
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex items-start gap-3 min-w-0">
                        <button type="button" onClick={() => author && openEmployeeProfile(author.id)}>
                          <Avatar employee={author} size="md" />
                        </button>
                        <div className="min-w-0">
                          <div className="flex items-center gap-1.5 min-w-0">
                            <button
                              type="button"
                              onClick={() => author && openEmployeeProfile(author.id)}
                              className="text-sm font-semibold text-slate-950 hover:text-blue-700 hover:underline truncate block transition-colors"
                            >
                              {author?.name}
                            </button>
                            {author?.isInstitutional && (
                              <span className="px-1.5 py-0.5 rounded bg-slate-900 text-white text-[10px] font-semibold shrink-0">
                                Oficial
                              </span>
                            )}
                            {post.isAutomated && (
                              <span className="px-1.5 py-0.5 rounded bg-slate-100 text-slate-600 border border-slate-200 text-[10px] font-medium shrink-0">
                                Automático
                              </span>
                            )}
                          </div>
                          <p className="text-xs text-slate-500 truncate">
                            {author?.role} · {author?.unit} ·{' '}
                            <span className="tabular-nums">{formatPostTimestamp(post.publishedAt)}</span>
                          </p>
                        </div>
                      </div>
                      <div className="flex items-center gap-2 shrink-0">
                        <span className={`inline-flex items-center gap-1 text-xs font-semibold ${meta.tone}`}>
                          <TypeIcon className="h-3.5 w-3.5" />
                          <span>{isContestEntry ? 'Concurso' : meta.label}</span>
                        </span>
                        {(post.authorId === currentUser.id || canAccessAdmin) && (
                          <div className="flex items-center gap-0.5 pl-1 border-l border-slate-200">
                            {post.authorId === currentUser.id && (
                              <button
                                type="button"
                                onClick={() => setEditingPost({ ...post })}
                                aria-label="Editar publicação"
                                title="Editar publicação"
                                className="p-1 rounded text-slate-400 hover:text-slate-900 hover:bg-slate-100"
                              >
                                <Pencil className="h-3.5 w-3.5" />
                              </button>
                            )}
                            <button
                              type="button"
                              onClick={() => setDeleteTarget(post)}
                              aria-label="Excluir publicação"
                              title={
                                post.authorId === currentUser.id
                                  ? 'Excluir publicação'
                                  : 'Remover publicação (moderação)'
                              }
                              className="p-1 rounded text-slate-400 hover:text-red-700 hover:bg-red-50"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </button>
                          </div>
                        )}
                      </div>
                    </div>

                    <p id={`post-content-${post.id}`} className={`text-sm text-slate-800 leading-relaxed whitespace-pre-line break-words ${post.content.length > 280 && !expandedPosts[post.id] ? 'line-clamp-4' : ''}`}>
                      <MentionText
                        text={post.content}
                        employees={employees}
                        onMentionClick={(id) => openEmployeeProfile(id)}
                        onHashtagClick={(tag) => setActiveSocialHashtag(tag)}
                      />
                    </p>

                    {post.content.length > 280 && <button type="button" aria-expanded={Boolean(expandedPosts[post.id])} aria-controls={`post-content-${post.id}`} onClick={() => setExpandedPosts((previous) => ({ ...previous, [post.id]: !previous[post.id] }))} className="min-h-11 text-sm font-semibold text-blue-700 hover:underline">{expandedPosts[post.id] ? 'Ver menos' : 'Continuar lendo'}</button>}

                    {recognized && (
                      <button
                        type="button"
                        onClick={() => openEmployeeProfile(recognized.id)}
                        className="w-full flex items-center gap-3 p-3.5 rounded-xl bg-gradient-to-r from-blue-50 to-slate-50 border border-blue-100 hover:border-blue-300 transition-all text-left"
                      >
                        <Avatar employee={recognized} size="sm" />
                        <div className="min-w-0 flex-1">
                          <p className="text-xs font-semibold text-slate-950">{recognized.name}</p>
                          <p className="text-xs text-slate-600 truncate">
                            {recognized.role} · {recognized.unit}
                          </p>
                        </div>
                        <Award className="h-4 w-4 text-blue-700 shrink-0" />
                      </button>
                    )}

                    {post.coverImage && (
                      <div className="rounded-xl overflow-hidden aspect-[16/10] max-h-96 bg-slate-100 relative group">
                        <SafeImage
                          src={post.coverImage}
                          alt={post.title}
                          className="w-full h-full object-cover group-hover:scale-[1.015] transition-transform duration-300"
                        />
                      </div>
                    )}

                    <div className="space-y-2.5 pt-3 border-t border-slate-100">
                      {/* Active reaction pills summary */}
                      {(() => {
                        const reactionMap = post.reactions || (post.likes > 0 ? { like: post.likes } : {});
                        const entries = REACTION_OPTIONS.filter((r) => (reactionMap[r.id] || 0) > 0);
                        if (entries.length === 0) return null;
                        return (
                          <div className="flex flex-wrap items-center gap-1.5">
                            {entries.map((r) => {
                              const count = reactionMap[r.id] || 0;
                              const isMine =
                                post.myReaction === r.id || (!post.myReaction && r.id === 'like' && post.likedByMe);
                              return (
                                <button
                                  key={r.id}
                                  type="button"
                                  onClick={() => handleReactWithPop(post.id, r.id)}
                                  title={`${r.label} (${count})`}
                                  className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-semibold border transition-all hover:scale-105 ${
                                    isMine
                                      ? r.activeClass
                                      : 'bg-slate-50 border-slate-200 text-slate-700 hover:bg-slate-100'
                                  }`}
                                >
                                  <span>{r.emoji}</span>
                                  <span className="tabular-nums">{count}</span>
                                </button>
                              );
                            })}
                          </div>
                        );
                      })()}

                      <div className="flex flex-wrap items-center justify-between gap-3">
                        <div className="flex items-center gap-2 sm:gap-4 relative">
                          <div className="relative flex items-center gap-1" onMouseEnter={() => { if (window.matchMedia('(hover: hover)').matches) setHoveredReactionId(post.id); }} onMouseLeave={() => setHoveredReactionId(null)} onKeyDown={(event) => { if (event.key === 'Escape') { setHoveredReactionId(null); setReactionPickerPostId(null); } }}>
                            <button
                              type="button"
                              onClick={() => handleLikeWithPop(post.id)}
                              className={`jrca-like-btn text-xs font-semibold ${
                                post.likedByMe || post.myReaction ? 'text-red-600' : 'text-slate-600'
                              }`}
                            >
                              {(() => {
                                const mine = post.myReaction
                                  ? REACTION_OPTIONS.find((o) => o.id === post.myReaction)
                                  : undefined;
                                if (mine && mine.id !== 'like') {
                                  return (
                                    <span className={`text-sm leading-none ${isPopped ? 'animate-heart-pop' : ''}`}>
                                      {mine.emoji}
                                    </span>
                                  );
                                }
                                return (
                                  <Heart
                                    className={`h-4 w-4 ${post.likedByMe ? 'fill-current' : ''} ${
                                      isPopped ? 'animate-heart-pop' : ''
                                    }`}
                                  />
                                );
                              })()}
                              <span className="tabular-nums">
                                {post.likes} {isContestEntry ? 'voto(s)' : ''}
                              </span>
                            </button>
                            <button
                              type="button"
                              onClick={() =>
                                setReactionPickerPostId((cur) => (cur === post.id ? null : post.id))
                              }
                              aria-label="Escolher reação"
                              aria-expanded={reactionPickerPostId === post.id || hoveredReactionId === post.id}
                              title="Outras reações"
                              className="px-1.5 py-1 rounded-md text-xs text-slate-400 hover:text-slate-800 hover:bg-slate-100 transition-colors"
                            >
                              +
                            </button>

                            {(reactionPickerPostId === post.id || hoveredReactionId === post.id) && (
                              <div className="absolute left-0 bottom-full z-30 flex items-center gap-1 px-2 py-1.5 rounded-full bg-white border border-slate-200 shadow-lg animate-pop-in">
                                {REACTION_OPTIONS.map((r) => {
                                  const selected =
                                    post.myReaction === r.id || (!post.myReaction && r.id === 'like' && post.likedByMe);
                                  return (
                                    <button
                                      key={r.id}
                                      type="button"
                                      onClick={() => handleReactWithPop(post.id, r.id)}
                                      title={r.label}
                                      aria-label={r.label}
                                      className={`h-11 w-11 rounded-full flex items-center justify-center text-base transition-transform hover:scale-110 ${
                                        selected ? 'bg-slate-100 ring-1 ring-slate-300' : 'hover:bg-slate-50'
                                      }`}
                                    >
                                      {r.emoji}
                                    </button>
                                  );
                                })}
                              </div>
                            )}
                          </div>

                          <button
                            type="button"
                            onClick={() =>
                              setExpandedComments((prev) => ({ ...prev, [post.id]: !prev[post.id] }))
                            }
                            className="jrca-action-btn text-xs font-medium text-slate-600 hover:!text-blue-700 hover:!bg-blue-50"
                          >
                            <MessageCircle className="h-4 w-4" />
                            <span className="tabular-nums">{post.comments.length} comentários</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => sharePublication(post.id)}
                            className="jrca-action-btn text-xs font-medium text-slate-600"
                          >
                            <Share2 className="h-4 w-4" />
                            <span className="tabular-nums">{post.shares}</span>
                          </button>
                        </div>
                        {isContestEntry && (
                          <span className="text-[11px] font-semibold text-red-600">
                            Mais curtida vence
                          </span>
                        )}
                      </div>
                    </div>

                    {showComments && (
                      <div className="pt-2 space-y-2.5">
                        {post.comments.map((c) => {
                          const cAuthor = getEmployeeById(c.authorId);
                          return (
                            <div key={c.id} className="flex items-start gap-2.5">
                              <Avatar employee={cAuthor} size="xs" />
                              <div className="flex-1 bg-slate-50 rounded-xl px-3.5 py-2">
                                <div className="flex items-center justify-between gap-2">
                                  <button
                                    type="button"
                                    onClick={() => cAuthor && openEmployeeProfile(cAuthor.id)}
                                    className="text-xs font-semibold text-slate-900 hover:underline"
                                  >
                                    {cAuthor?.name}
                                  </button>
                                  <span className="text-[11px] text-slate-400">{c.createdAt}</span>
                                </div>
                                <p className="text-xs text-slate-700 mt-0.5 leading-relaxed">
                                  <MentionText
                                    text={c.text}
                                    employees={employees}
                                    onMentionClick={(id) => openEmployeeProfile(id)}
                                    onHashtagClick={(tag) => setActiveSocialHashtag(tag)}
                                  />
                                </p>
                              </div>
                            </div>
                          );
                        })}

                        <form
                          onSubmit={(e) => {
                            e.preventDefault();
                            const text = commentDrafts[post.id] || '';
                            if (!text.trim()) return;
                            addCommentToPublication(post.id, text);
                            setCommentDrafts((prev) => ({ ...prev, [post.id]: '' }));
                            setCommentMentionTarget(null);
                          }}
                          className="flex items-center gap-2 pt-1 relative"
                        >
                          <Avatar employee={currentUser} size="xs" />
                          <div className="flex-1 relative">
                            <input
                              type="text"
                              value={commentDrafts[post.id] || ''}
                              onChange={(e) => handleCommentChange(post.id, e.target.value)}
                              placeholder="Comentar... (use @ para marcar alguém)"
                              className="w-full h-9 px-3 rounded-lg border border-slate-200 text-xs focus:outline-none focus:border-blue-600 focus:ring-2 focus:ring-blue-600/15"
                            />
                            {commentMentionTarget?.postId === post.id &&
                              commentMentionSuggestions.length > 0 && (
                                <div className="absolute left-0 right-0 bottom-full mb-1 bg-white border border-slate-200 rounded-xl shadow-xl z-30 overflow-hidden animate-pop-in">
                                  {commentMentionSuggestions.map((emp) => (
                                    <button
                                      key={emp.id}
                                      type="button"
                                      onClick={() => insertCommentMention(post.id, emp)}
                                      className="w-full px-3 py-1.5 flex items-center gap-2 text-left text-xs hover:bg-blue-50"
                                    >
                                      <Avatar employee={emp} size="xs" />
                                      <span className="font-semibold text-slate-900 truncate">
                                        {emp.name}
                                      </span>
                                    </button>
                                  ))}
                                </div>
                              )}
                          </div>
                          <button
                            type="submit"
                            className="h-9 px-3.5 rounded-lg text-xs font-semibold text-white bg-slate-950 hover:bg-blue-700 transition-colors"
                          >
                            Enviar
                          </button>
                        </form>
                      </div>
                    )}
                  </article>
                );
              })
            )}
          </div>
        </div>

        {/* Right Engaging Sidebar */}
        <aside className="xl:col-span-4 space-y-5 xl:sticky xl:top-24 min-w-0">
          {/* Live Featured Contest Ranking */}
          {activeContest && (
            <section className="rounded-2xl overflow-hidden border border-slate-200 bg-white shadow-sm">
              <div className="p-4 bg-white border-b border-slate-200">
                <div className="flex items-center justify-between gap-2">
                  <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-900">
                    <Crown className="h-4 w-4 text-amber-500" />
                    <span>Ranking em tempo real</span>
                  </span>
                  <span className="text-[11px] font-mono text-slate-500">
                    {activeContest.contestHashtag}
                  </span>
                </div>
                <h2 className="font-display text-base font-bold text-slate-950 mt-1.5 leading-snug">
                  {activeContest.title}
                </h2>
                <p className="text-xs text-slate-600 mt-1">
                  Critério: {RANKING_CRITERIA_LABELS[activeContest.rankingCriteria || 'curtidas']} · Até {activeContest.endDate}.
                </p>
                <div className="mt-2.5">
                  <select
                    value={rankingUnitFilter}
                    onChange={(e) => setRankingUnitFilter(e.target.value)}
                    aria-label="Filtrar ranking por unidade"
                    className="w-full h-8 px-2.5 rounded-lg border border-slate-200 bg-slate-50 text-xs text-slate-700 focus:outline-none focus:bg-white focus:border-blue-600"
                  >
                    <option value="Todas">Todas as unidades ({portalConfig.units.length})</option>
                    {portalConfig.units.map((u) => (
                      <option key={u} value={u}>
                        {u}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              {activeContest.winnerEmployeeId && (() => {
                const winner = getEmployeeById(activeContest.winnerEmployeeId);
                return (
                  <div className="mx-4 mt-3 p-2.5 rounded-lg bg-emerald-50 border border-emerald-200 flex items-center gap-2 text-xs text-emerald-900">
                    <Trophy className="h-4 w-4 text-emerald-600 shrink-0" />
                    <span className="font-semibold truncate">
                      Vencedor: {winner?.name}
                    </span>
                  </div>
                );
              })()}

              {activeContest.showRanking === false ? (
                <div className="p-5 text-center space-y-1">
                  <EyeOff className="h-4 w-4 text-slate-400 mx-auto" />
                  <p className="text-xs font-semibold text-slate-700">Ranking oculto até a apuração</p>
                  <p className="text-[11px] text-slate-500">Continue curtindo e compartilhando!</p>
                </div>
              ) : contestLeaderboard.length === 0 ? (
                <div className="p-5 text-center space-y-1">
                  <p className="text-xs font-semibold text-slate-700">Nenhum participante nesta unidade</p>
                  <p className="text-[11px] text-slate-500">
                    Escolha outra unidade ou visualize o ranking geral.
                  </p>
                </div>
              ) : (
                <div className="p-4 divide-y divide-slate-100">
                  {contestLeaderboard.map((item, i) => {
                    const entry = item.post;
                    const eAuthor = getEmployeeById(entry.authorId);
                    const isWinner = activeContest.winnerPostId === entry.id;
                    return (
                      <div
                        key={entry.id}
                        className="py-2.5 first:pt-0 last:pb-0 flex items-center gap-3"
                      >
                        <span
                          className={`h-6 w-6 rounded-full text-xs font-bold flex items-center justify-center shrink-0 tabular-nums ${
                            isWinner
                              ? 'bg-emerald-600 text-white'
                              : i === 0
                              ? 'bg-slate-900 text-white'
                              : i === 1
                              ? 'bg-slate-600 text-white'
                              : 'bg-slate-400 text-white'
                          }`}
                        >
                          {i + 1}
                        </span>
                        {entry.coverImage && (
                          <div className="h-10 w-10 rounded-lg overflow-hidden shrink-0 bg-slate-100">
                            <SafeImage src={entry.coverImage} alt={eAuthor?.name || 'Foto'} />
                          </div>
                        )}
                        <div className="min-w-0 flex-1">
                          <p className="text-xs font-semibold text-slate-900 truncate">
                            {eAuthor?.name}
                          </p>
                          <p className="text-[11px] text-slate-500 truncate">
                            {eAuthor?.unit.split(' — ')[0]}
                          </p>
                        </div>
                        <button
                          type="button"
                          onClick={() => handleLikeWithPop(entry.id)}
                          className={`group inline-flex items-center gap-1 px-2 py-1 rounded-md text-xs font-semibold tabular-nums transition-all duration-150 hover:-translate-y-0.5 hover:shadow-sm ${
                            entry.likedByMe
                              ? 'bg-red-50 text-red-600'
                              : 'bg-slate-100 text-slate-700 hover:bg-red-50 hover:text-red-600'
                          }`}
                        >
                          <Heart className={`h-3 w-3 transition-transform duration-150 group-hover:scale-125 ${entry.likedByMe ? 'fill-current animate-heart-pop' : ''}`} />
                          <span>{item.score}</span>
                        </button>
                      </div>
                    );
                  })}
                </div>
              )}

              <div className="px-4 pb-4 flex gap-2">
                <button
                  type="button"
                  onClick={() => {
                    setActiveSocialHashtag(activeContest.contestHashtag || null);
                  }}
                  className="flex-1 py-2 rounded-lg text-xs font-semibold bg-slate-900 text-white hover:bg-slate-800 transition-colors"
                >
                  Ver todas as fotos
                </button>
                <button
                  type="button"
                  onClick={() => setPortalPage('campanhas')}
                  className="px-3 py-2 rounded-lg text-xs font-semibold border border-slate-200 text-slate-700 hover:bg-slate-50 transition-colors"
                >
                  Regras
                </button>
              </div>
            </section>
          )}

          {/* Trending Topics */}
          <section className="bg-white border border-slate-200 rounded-2xl overflow-hidden shadow-sm">
            <div className="bg-slate-50 border-b border-slate-200 px-4 py-3 flex items-center justify-between gap-2">
              <h2 className="font-display text-sm font-bold text-slate-900">Tópicos</h2>
              {canAccessAdmin && (
                <button
                  type="button"
                  onClick={() => setTopicModalOpen(true)}
                  className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md bg-slate-900 hover:bg-slate-800 text-white text-[11px] font-semibold transition-colors"
                >
                  <Plus className="h-3 w-3" />
                  <span>Criar tópico</span>
                </button>
              )}
            </div>
            <div className="p-4 space-y-2">
              {activeTopics.map((topic) => (
                <button
                  key={topic.id}
                  type="button"
                  onClick={() =>
                    setActiveSocialHashtag(
                      activeSocialHashtag === topic.hashtag ? null : topic.hashtag
                    )
                  }
                  className={`w-full p-2.5 rounded-xl border text-left transition-all ${
                    activeSocialHashtag === topic.hashtag
                      ? 'border-blue-600 bg-blue-50/70'
                      : 'border-slate-100 hover:border-slate-300 hover:bg-slate-50'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-bold text-slate-900">{topic.label}</span>
                    <span className="text-[11px] font-semibold text-blue-700">
                      {topic.hashtag}
                    </span>
                  </div>
                  <p className="text-[11px] text-slate-500 mt-0.5 line-clamp-2">
                    {topic.description}
                  </p>
                </button>
              ))}
            </div>
          </section>

          {/* Quick Poll inside Feed */}
          {activePoll && activePoll.options && (
            <section className="bg-white border border-slate-200 rounded-2xl p-5 space-y-3">
              <div className="flex items-center justify-between">
                <h2 className="font-display text-sm font-bold text-slate-950">Enquete rápida</h2>
                <span className="text-[11px] text-slate-500 tabular-nums">
                  {activePoll.participantsCount} votos
                </span>
              </div>
              <p className="text-xs font-medium text-slate-800 leading-relaxed">
                {activePoll.title}
              </p>
              <div className="space-y-1.5">
                {activePoll.options.slice(0, 3).map((opt) => {
                  const total = activePoll.options!.reduce((s, o) => s + o.votes, 0);
                  const pct = total > 0 ? Math.round((opt.votes / total) * 100) : 0;
                  const selected = activePoll.userVoteOptionId === opt.id;
                  return (
                    <button
                      key={opt.id}
                      type="button"
                      disabled={activePoll.userParticipated}
                      onClick={() => voteInCampaign(activePoll.id, opt.id)}
                      className={`w-full relative overflow-hidden rounded-lg border px-3 py-2 text-left text-xs transition-colors ${
                        selected ? 'border-blue-600' : 'border-slate-200 hover:border-blue-400'
                      }`}
                    >
                      {activePoll.userParticipated && (
                        <div
                          className="absolute inset-y-0 left-0 bg-blue-100/80 transition-all duration-500"
                          style={{ width: `${pct}%` }}
                        />
                      )}
                      <div className="relative flex items-center justify-between gap-2">
                        <span className="font-medium text-slate-900 flex items-center gap-1.5 truncate">
                          {selected && <Check className="h-3.5 w-3.5 text-blue-700 shrink-0" />}
                          <span className="truncate">{opt.label}</span>
                        </span>
                        {activePoll.userParticipated && (
                          <span className="font-mono text-[11px] tabular-nums text-slate-700">
                            {pct}%
                          </span>
                        )}
                      </div>
                    </button>
                  );
                })}
              </div>
            </section>
          )}
        </aside>
      </div>

      {/* Edit Modal */}
      <Modal
        open={!!editingPost}
        onClose={() => setEditingPost(null)}
        title="Editar publicação"
        footer={
          editingPost && (
            <>
              <button
                type="button"
                onClick={() => setEditingPost(null)}
                className="px-4 py-2 rounded-lg border border-slate-200 text-xs font-medium text-slate-700"
              >
                Cancelar
              </button>
              <button
                type="button"
                disabled={!editingPost.content.trim()}
                onClick={() => {
                  savePublication(editingPost);
                  setEditingPost(null);
                }}
                className="px-4 py-2 rounded-lg text-xs font-semibold text-white disabled:opacity-40"
                style={{ backgroundColor: portalConfig.accentColor }}
              >
                Salvar alterações
              </button>
            </>
          )
        }
      >
        {editingPost && (
          <textarea
            rows={5}
            value={editingPost.content}
            onChange={(e) => setEditingPost({ ...editingPost, content: e.target.value })}
            className="w-full p-3 rounded-lg border border-slate-300 text-sm leading-relaxed focus:outline-none focus:border-blue-600"
          />
        )}
      </Modal>

      {/* Delete Modal */}
      <Modal
        open={!!deleteTarget}
        onClose={() => setDeleteTarget(null)}
        title="Excluir publicação?"
        maxWidthClass="max-w-md"
        footer={
          deleteTarget && (
            <>
              <button
                type="button"
                onClick={() => setDeleteTarget(null)}
                className="px-4 py-2 rounded-lg border border-slate-200 text-xs font-medium text-slate-700"
              >
                Cancelar
              </button>
              <button
                type="button"
                onClick={() => {
                  deletePublication(deleteTarget.id);
                  setDeleteTarget(null);
                }}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg text-xs font-semibold text-white bg-red-600 hover:bg-red-700"
              >
                <Trash2 className="h-3.5 w-3.5" />
                <span>Excluir</span>
              </button>
            </>
          )
        }
      >
        <p className="text-sm text-slate-600 leading-relaxed">
          Esta publicação será removida do feed corporativo e do perfil do colaborador. Um registro com o autor original, trecho do conteúdo e responsável pela exclusão ficará salvo na Auditoria.
        </p>
      </Modal>

      {/* Quick Create Topic Modal for DP/Admin */}
      <Modal
        open={topicModalOpen}
        onClose={() => setTopicModalOpen(false)}
        title="Criar novo tópico na Rede Social"
        subtitle="O tópico aparecerá imediatamente como atalho no compositor e na barra lateral."
        maxWidthClass="max-w-md"
        footer={
          <>
            <button
              type="button"
              onClick={() => setTopicModalOpen(false)}
              className="px-4 py-2 rounded-lg border border-slate-300 bg-white text-xs font-medium text-slate-700"
            >
              Cancelar
            </button>
            <button
              type="button"
              disabled={!newTopic.label.trim() || !newTopic.hashtag.trim()}
              onClick={() => {
                addFeedTopic({ ...newTopic, active: true });
                setNewTopic({ label: '', hashtag: '', description: '', color: '#1d4ed8' });
                setTopicModalOpen(false);
              }}
              className="px-4 py-2 rounded-lg text-xs font-semibold text-white bg-blue-700 hover:bg-blue-800 disabled:opacity-40"
            >
              Criar tópico
            </button>
          </>
        }
      >
        <div className="space-y-3">
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">Nome do tópico</label>
            <input
              type="text"
              value={newTopic.label}
              onChange={(e) => setNewTopic({ ...newTopic, label: e.target.value })}
              placeholder="Ex.: Dia das Mães JRCA"
              className="w-full h-9 px-3 rounded-lg border border-slate-300 text-sm focus:outline-none focus:border-blue-600"
            />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Hashtag</label>
              <input
                type="text"
                value={newTopic.hashtag}
                onChange={(e) => setNewTopic({ ...newTopic, hashtag: e.target.value })}
                placeholder="#DiaDasMaes"
                className="w-full h-9 px-3 rounded-lg border border-slate-300 text-xs font-mono focus:outline-none focus:border-blue-600"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Cor</label>
              <div className="flex items-center gap-2 h-9 px-2 rounded-lg border border-slate-300 bg-white">
                <input
                  type="color"
                  value={newTopic.color}
                  onChange={(e) => setNewTopic({ ...newTopic, color: e.target.value })}
                  aria-label="Escolher cor do tópico"
                  className="h-6 w-8 rounded border-0 bg-transparent p-0 cursor-pointer shrink-0"
                />
                <input
                  type="text"
                  value={newTopic.color}
                  onChange={(e) => setNewTopic({ ...newTopic, color: e.target.value })}
                  maxLength={7}
                  className="w-full text-xs font-mono text-slate-700 focus:outline-none uppercase"
                />
              </div>
            </div>
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">Descrição</label>
            <textarea
              rows={2}
              value={newTopic.description}
              onChange={(e) => setNewTopic({ ...newTopic, description: e.target.value })}
              placeholder="Explique como participar usando esta hashtag..."
              className="w-full p-2.5 rounded-lg border border-slate-300 text-xs focus:outline-none focus:border-blue-600"
            />
          </div>
        </div>
      </Modal>
    </div>
  );
};
