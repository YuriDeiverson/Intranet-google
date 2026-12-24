import React, { useState, useEffect } from 'react';
import {
  ArrowRight,
  Award,
  Calendar,
  Check,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  ExternalLink,
  Heart,
  MessageCircle,
  Send,
  UserPlus,
} from 'lucide-react';
import { useIntranet } from '../../context/IntranetContext';
import { Avatar } from '../shared/Avatar';
import { SafeImage } from '../shared/SafeImage';
import { SystemIcon } from '../shared/SystemIcon';
import { Modal } from '../shared/Modal';
import { Employee } from '../../types/intranet';
import { isAudienceVisibleToUser } from '../../utils/audience';
import { parseUnitLocation } from '../../utils/holidays';

export const PortalHome: React.FC = () => {
  const {
    banners,
    publications,
    employees,
    events,
    campaigns,
    systems,
    homepageWidgets,
    currentUser,
    canAccessAdmin,
    portalConfig,
    setPortalPage,
    setActiveSocialHashtag,
    setAgendaFocusEventId,
    openEmployeeProfile,
    getEmployeeById,
    toggleLikePublication,
    confirmReadPublication,
    voteInCampaign,
    launchSystem,
    sendBirthdayWish,
  } = useIntranet();

  const [bannerIndex, setBannerIndex] = useState(0);
  const [birthdayTarget, setBirthdayTarget] = useState<Employee | null>(null);
  const [wishText, setWishText] = useState('');
  const [monthBirthdaysOpen, setMonthBirthdaysOpen] = useState(false);
  const [selectedMonth, setSelectedMonth] = useState('12');
  const [monthUnitFilter, setMonthUnitFilter] = useState('Todas');
  const [bannerPaused, setBannerPaused] = useState(false);

  const activeBanners = [...banners]
    .filter((b) => b.active)
    .sort((a, b) => a.order - b.order);

  useEffect(() => {
    if (activeBanners.length <= 1 || bannerPaused) return;
    const timer = window.setInterval(() => {
      setBannerIndex((prev) => (prev + 1) % activeBanners.length);
    }, 6500);
    return () => window.clearInterval(timer);
  }, [activeBanners.length, bannerPaused]);

  const orderedWidgets = [...homepageWidgets]
    .filter((w) => w.enabled)
    .sort((a, b) => a.order - b.order);

  const bannerWidget = orderedWidgets.find((w) => w.id === 'banner');
  const mainWidgets = orderedWidgets.filter((w) => w.column === 'main');
  const sideWidgets = orderedWidgets.filter((w) => w.column === 'side');

  const safeBannerIdx = activeBanners.length > 0 ? bannerIndex % activeBanners.length : 0;
  const currentBanner = activeBanners[safeBannerIdx];

  const todayBirthdays = employees.filter(
    (e) => e.active && !e.isInstitutional && e.birthday === '12-22'
  );
  const anniversaries = employees.filter(
    (e) => e.active && !e.isInstitutional && e.hireDate.endsWith('-12-22')
  );
  const newHires = [...employees]
    .filter((e) => e.active && !e.isInstitutional)
    .sort((a, b) => (a.hireDate < b.hireDate ? 1 : -1))
    .slice(0, 4);

  const muralPosts = publications.filter(
    (p) =>
      p.kind === 'mural' &&
      p.status === 'publicado' &&
      isAudienceVisibleToUser(p.audience, currentUser, canAccessAdmin)
  );
  const socialPosts = publications.filter((p) => p.kind === 'social' && p.status === 'publicado');
  const activeCampaigns = campaigns.filter((c) => c.status === 'ativa');
  const carnavalCampaign = activeCampaigns.find((c) => c.contestHashtag);
  const topSystems = [...systems]
    .filter((s) => s.active)
    .sort((a, b) => Number(b.favorite) - Number(a.favorite) || b.clicks - a.clicks);

  const upcomingEvents = [...events].sort((a, b) => (a.date > b.date ? 1 : -1));

  const formatShortDate = (iso: string) => {
    const [, m, d] = iso.split('-');
    const months = ['jan', 'fev', 'mar', 'abr', 'mai', 'jun', 'jul', 'ago', 'set', 'out', 'nov', 'dez'];
    return { day: d, month: months[Number(m) - 1] || m };
  };

  const renderMainWidget = (id: string, title: string, maxItems: number) => {
    if (id === 'comunicados') {
      const items = muralPosts.slice(0, maxItems);
      return (
        <section key={id} className="bg-white border border-slate-200 rounded-xl overflow-hidden jrca-subtle-card">
          <div className="px-5 py-4 flex items-center justify-between border-b border-slate-100">
            <h2 className="font-display text-base font-semibold text-slate-900">{title}</h2>
            <button
              type="button"
              onClick={() => setPortalPage('mural')}
              className="text-xs font-medium inline-flex items-center gap-1 hover:underline whitespace-nowrap shrink-0"
              style={{ color: portalConfig.accentColor }}
            >
              <span>Ver todos</span>
              <ArrowRight className="h-3.5 w-3.5" />
            </button>
          </div>
          <div className="divide-y divide-slate-100">
            {items.map((post) => {
              const author = getEmployeeById(post.authorId);
              const isConfirmed = post.confirmedByIds.includes(currentUser.id);
              return (
                <article key={post.id} className="p-5 hover:bg-slate-50/70 transition-colors">
                  <div className="flex items-start justify-between gap-4">
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-slate-500 mb-1.5">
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
                        <span className="tabular-nums">{post.publishedAt.split('-').reverse().join('/')}</span>
                        {author && (
                          <>
                            <span aria-hidden="true">·</span>
                            <span>{author.name}</span>
                          </>
                        )}
                      </div>
                      <h3 className="text-[15px] font-semibold text-slate-900 leading-snug">
                        {post.title}
                      </h3>
                      <p className="text-sm text-slate-600 mt-1 line-clamp-2">{post.subtitle}</p>
                      <div className="flex flex-wrap items-center gap-4 mt-3">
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
                          onClick={() => setPortalPage('mural')}
                          className="jrca-action-btn text-xs font-medium text-slate-500"
                        >
                          <MessageCircle className="h-3.5 w-3.5" />
                          <span className="tabular-nums">{post.comments.length}</span>
                        </button>
                        {post.requiresReadConfirmation && (
                          <button
                            type="button"
                            onClick={() => confirmReadPublication(post.id)}
                            disabled={isConfirmed}
                            className={`inline-flex items-center gap-1.5 text-xs font-medium transition-colors ${
                              isConfirmed
                                ? 'text-emerald-700 cursor-default'
                                : 'text-blue-700 hover:underline'
                            }`}
                          >
                            {isConfirmed ? (
                              <>
                                <CheckCircle2 className="h-3.5 w-3.5" />
                                <span>Leitura confirmada</span>
                              </>
                            ) : (
                              <span>Confirmar leitura</span>
                            )}
                          </button>
                        )}
                      </div>
                    </div>
                    {post.coverImage && (
                      <div className="hidden sm:block w-28 h-20 rounded-lg overflow-hidden shrink-0 bg-slate-100">
                        <SafeImage src={post.coverImage} alt={post.title} />
                      </div>
                    )}
                  </div>
                </article>
              );
            })}
          </div>
        </section>
      );
    }

    if (id === 'feed_social') {
      const items = socialPosts.slice(0, maxItems);
      const typeLabel: Record<string, string> = {
        reconhecimento: 'Reconhecimento',
        boas_vindas: 'Boas-vindas',
        conquista: 'Conquista',
        institucional: 'Institucional',
        comum: 'Publicação',
      };
      return (
        <section key={id} className="bg-white border border-slate-200 rounded-xl overflow-hidden jrca-subtle-card">
          <div className="px-5 py-4 flex items-center justify-between border-b border-slate-100">
            <h2 className="font-display text-base font-semibold text-slate-900">{title}</h2>
            <button
              type="button"
              onClick={() => setPortalPage('social')}
              className="text-xs font-medium inline-flex items-center gap-1 hover:underline whitespace-nowrap shrink-0"
              style={{ color: portalConfig.accentColor }}
            >
              <span>Abrir rede social</span>
              <ArrowRight className="h-3.5 w-3.5" />
            </button>
          </div>
          <div className="divide-y divide-slate-100">
            {items.map((post) => {
              const author = getEmployeeById(post.authorId);
              const recognized = post.recognizedEmployeeId
                ? getEmployeeById(post.recognizedEmployeeId)
                : undefined;
              return (
                <article key={post.id} className="p-5">
                  <div className="flex items-start gap-3">
                    <button type="button" onClick={() => author && openEmployeeProfile(author.id)}>
                      <Avatar employee={author} size="md" />
                    </button>
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-x-2 text-sm">
                        <button
                          type="button"
                          onClick={() => author && openEmployeeProfile(author.id)}
                          className="font-semibold text-slate-900 hover:underline"
                        >
                          {author?.name}
                        </button>
                        <span className="text-slate-300">·</span>
                        <span className="text-xs text-slate-500">
                          {typeLabel[post.socialType || 'comum']}
                        </span>
                      </div>
                      <p className="text-xs text-slate-500 mt-0.5">
                        {author?.role} · {author?.unit}
                      </p>
                      <p className="text-sm text-slate-700 mt-2.5 leading-relaxed">{post.content}</p>
                      {recognized && post.socialType === 'reconhecimento' && (
                        <button
                          type="button"
                          onClick={() => openEmployeeProfile(recognized.id)}
                          className="mt-3 w-full flex items-center gap-3 p-3 rounded-lg bg-slate-50 hover:bg-slate-100 transition-colors text-left"
                        >
                          <Award className="h-4 w-4 text-blue-700 shrink-0" />
                          <div className="min-w-0">
                            <p className="text-xs font-semibold text-slate-900">
                              Reconheceu {recognized.name}
                            </p>
                            <p className="text-[11px] text-slate-500 truncate">
                              {recognized.role} · {recognized.unit}
                            </p>
                          </div>
                        </button>
                      )}
                      {post.coverImage && (
                        <div className="mt-3 rounded-lg overflow-hidden aspect-[16/9] max-h-64 bg-slate-100">
                          <SafeImage src={post.coverImage} alt={post.title} />
                        </div>
                      )}
                      <div className="flex items-center gap-5 mt-3">
                        <button
                          type="button"
                          onClick={() => toggleLikePublication(post.id)}
                          className={`jrca-like-btn text-xs font-medium ${
                            post.likedByMe ? 'text-red-600' : 'text-slate-500'
                          }`}
                        >
                          <Heart className={`h-3.5 w-3.5 ${post.likedByMe ? 'fill-current animate-heart-pop' : ''}`} />
                          <span className="tabular-nums">{post.likes} curtidas</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => setPortalPage('social')}
                          className="jrca-action-btn text-xs font-medium text-slate-500"
                        >
                          <MessageCircle className="h-3.5 w-3.5" />
                          <span className="tabular-nums">{post.comments.length} comentários</span>
                        </button>
                      </div>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        </section>
      );
    }

    if (id === 'campanhas') {
      const items = activeCampaigns.slice(0, maxItems);
      return (
        <section key={id} className="bg-white border border-slate-200 rounded-xl overflow-hidden">
          <div className="px-5 py-4 flex items-center justify-between border-b border-slate-100">
            <h2 className="font-display text-base font-semibold text-slate-900">{title}</h2>
            <button
              type="button"
              onClick={() => setPortalPage('campanhas')}
              className="text-xs font-medium inline-flex items-center gap-1 hover:underline"
              style={{ color: portalConfig.accentColor }}
            >
              <span>Participar</span>
              <ArrowRight className="h-3.5 w-3.5" />
            </button>
          </div>
          <div className="divide-y divide-slate-100">
            {items.map((camp) => {
              const totalVotes = camp.options?.reduce((acc, o) => acc + o.votes, 0) || 0;
              return (
                <div key={camp.id} className="p-5">
                  <div className="text-xs text-slate-500 mb-1">
                    <span className="font-medium text-slate-700 capitalize">{camp.kind}</span>
                    <span className="mx-1.5">·</span>
                    <span>Até {camp.endDate}</span>
                    <span className="mx-1.5">·</span>
                    <span className="tabular-nums">{camp.participantsCount} participações</span>
                  </div>
                  <h3 className="text-sm font-semibold text-slate-900">{camp.title}</h3>
                  {camp.options && (
                    <div className="mt-3 space-y-2">
                      {camp.options.slice(0, 3).map((opt) => {
                        const pct = totalVotes > 0 ? Math.round((opt.votes / totalVotes) * 100) : 0;
                        const selected = camp.userVoteOptionId === opt.id;
                        return (
                          <button
                            key={opt.id}
                            type="button"
                            disabled={camp.userParticipated}
                            onClick={() => voteInCampaign(camp.id, opt.id)}
                            className={`w-full relative overflow-hidden text-left px-3 py-2 rounded-lg border text-xs transition-colors ${
                              selected
                                ? 'border-blue-600 bg-blue-50/40'
                                : 'border-slate-200 hover:border-slate-300'
                            }`}
                          >
                            {camp.userParticipated && (
                              <div
                                className="absolute inset-y-0 left-0 bg-slate-100 transition-all"
                                style={{ width: `${pct}%` }}
                              />
                            )}
                            <div className="relative flex items-center justify-between gap-2">
                              <span className="font-medium text-slate-800 flex items-center gap-1.5">
                                {selected && <Check className="h-3.5 w-3.5 text-blue-700 shrink-0" />}
                                {opt.label}
                              </span>
                              {camp.userParticipated && (
                                <span className="font-mono tabular-nums text-slate-600 shrink-0">
                                  {pct}%
                                </span>
                              )}
                            </div>
                          </button>
                        );
                      })}
                    </div>
                  )}
                  {camp.kind === 'sorteio' && (
                    <button
                      type="button"
                      onClick={() => setPortalPage('campanhas')}
                      className="mt-3 inline-flex items-center gap-1.5 text-xs font-semibold hover:underline"
                      style={{ color: portalConfig.accentColor }}
                    >
                      <span>Ver detalhes do sorteio</span>
                      <ArrowRight className="h-3.5 w-3.5" />
                    </button>
                  )}
                </div>
              );
            })}
          </div>
        </section>
      );
    }

    return null;
  };

  const renderSideWidget = (id: string, title: string, maxItems: number) => {
    if (id === 'aniversariantes') {
      const items = todayBirthdays.slice(0, maxItems);
      return (
        <section key={id} className="bg-white border border-slate-200 rounded-xl p-5">
          <div className="flex items-center justify-between gap-2 mb-3.5">
            <h2 className="font-display text-sm font-semibold text-slate-900">{title}</h2>
            <div className="flex items-center gap-2 shrink-0">
              <span className="text-xs text-slate-500 tabular-nums">22 dez</span>
              <button
                type="button"
                onClick={() => setMonthBirthdaysOpen(true)}
                className="text-xs font-semibold hover:underline whitespace-nowrap"
                style={{ color: portalConfig.accentColor }}
              >
                Ver mês
              </button>
            </div>
          </div>
          <div className="divide-y divide-slate-100">
            {items.map((emp) => (
              <div key={emp.id} className="py-2.5 first:pt-0 last:pb-0 flex items-center justify-between gap-3">
                <button
                  type="button"
                  onClick={() => openEmployeeProfile(emp.id)}
                  className="flex items-center gap-2.5 min-w-0 text-left"
                >
                  <Avatar employee={emp} size="sm" />
                  <div className="min-w-0">
                    <p className="text-sm font-medium text-slate-900 truncate">{emp.name}</p>
                    <p className="text-xs text-slate-500 truncate">{emp.unit}</p>
                  </div>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setBirthdayTarget(emp);
                    setWishText(`Parabéns, ${emp.name.split(' ')[0]}! Desejo muita saúde e realizações no seu novo ciclo.`);
                  }}
                  className="px-2.5 py-1 rounded-md border border-slate-200 text-xs font-medium text-slate-700 hover:bg-slate-50 shrink-0 whitespace-nowrap"
                >
                  Parabenizar
                </button>
              </div>
            ))}
          </div>
          {todayBirthdays.length > items.length && (
            <button
              type="button"
              onClick={() => setPortalPage('colaboradores')}
              className="mt-3 pt-2.5 border-t border-slate-100 w-full text-center text-[11px] font-semibold text-blue-700 hover:underline"
            >
              +{todayBirthdays.length - items.length} aniversariantes hoje
            </button>
          )}
        </section>
      );
    }

    if (id === 'tempo_empresa') {
      const items = anniversaries.slice(0, maxItems);
      return (
        <section key={id} className="bg-white border border-slate-200 rounded-xl p-5">
          <div className="flex items-center justify-between mb-3.5">
            <h2 className="font-display text-sm font-semibold text-slate-900">{title}</h2>
            <span className="text-xs text-slate-500">Dezembro</span>
          </div>
          <div className="divide-y divide-slate-100">
            {items.map((emp) => (
              <button
                key={emp.id}
                type="button"
                onClick={() => openEmployeeProfile(emp.id)}
                className="w-full py-2.5 first:pt-0 last:pb-0 flex items-center justify-between gap-3 text-left hover:opacity-85 transition-opacity"
              >
                <div className="flex items-center gap-2.5 min-w-0">
                  <Avatar employee={emp} size="sm" />
                  <div className="min-w-0">
                    <p className="text-sm font-medium text-slate-900 truncate">{emp.name}</p>
                    <p className="text-xs text-slate-500 truncate">{emp.department}</p>
                  </div>
                </div>
                <span className="text-xs font-semibold text-slate-800 font-mono tabular-nums whitespace-nowrap shrink-0">
                  {emp.tenureLabel}
                </span>
              </button>
            ))}
          </div>
          {anniversaries.length > items.length && (
            <p className="mt-3 pt-2.5 border-t border-slate-100 text-center text-[11px] text-slate-500 tabular-nums">
              +{anniversaries.length - items.length} colegas celebram hoje
            </p>
          )}
        </section>
      );
    }

    if (id === 'novos_colaboradores') {
      const items = newHires.slice(0, maxItems);
      return (
        <section key={id} className="bg-white border border-slate-200 rounded-xl p-5">
          <div className="flex items-center justify-between mb-3.5">
            <h2 className="font-display text-sm font-semibold text-slate-900">{title}</h2>
            <UserPlus className="h-4 w-4 text-slate-400" />
          </div>
          <div className="divide-y divide-slate-100">
            {items.map((emp) => (
              <button
                key={emp.id}
                type="button"
                onClick={() => openEmployeeProfile(emp.id)}
                className="w-full py-2.5 first:pt-0 last:pb-0 flex items-center gap-2.5 text-left hover:opacity-85 transition-opacity"
              >
                <Avatar employee={emp} size="sm" />
                <div className="min-w-0">
                  <p className="text-sm font-medium text-slate-900 truncate">{emp.name}</p>
                  <p className="text-xs text-slate-500 truncate">
                    {emp.role} · {emp.unit}
                  </p>
                </div>
              </button>
            ))}
          </div>
        </section>
      );
    }

    if (id === 'sistemas') {
      const items = topSystems.slice(0, maxItems);
      return (
        <section key={id} className="bg-white border border-slate-200 rounded-xl p-5">
          <div className="flex items-center justify-between mb-3.5">
            <h2 className="font-display text-sm font-semibold text-slate-900">{title}</h2>
            <button
              type="button"
              onClick={() => setPortalPage('sistemas')}
              className="text-xs font-medium hover:underline whitespace-nowrap"
              style={{ color: portalConfig.accentColor }}
            >
              Todos
            </button>
          </div>
          <div className="grid grid-cols-2 gap-2">
            {items.map((sys) => (
              <button
                key={sys.id}
                type="button"
                onClick={() => launchSystem(sys.id)}
                className="group p-2.5 rounded-lg border border-slate-200 hover:border-slate-300 hover:bg-slate-50 text-left transition-colors"
              >
                <div className="flex items-center justify-between mb-1.5">
                  <SystemIcon iconKey={sys.iconKey} className="h-4 w-4 text-slate-600" />
                  <ExternalLink className="h-3 w-3 text-slate-300 group-hover:text-slate-600" />
                </div>
                <p className="text-xs font-semibold text-slate-900 truncate">{sys.name}</p>
              </button>
            ))}
          </div>
        </section>
      );
    }

    if (id === 'eventos') {
      const items = upcomingEvents.slice(0, maxItems);
      return (
        <section key={id} className="bg-white border border-slate-200 rounded-xl p-5">
          <div className="flex items-center justify-between mb-3.5">
            <h2 className="font-display text-sm font-semibold text-slate-900">{title}</h2>
            <button
              type="button"
              onClick={() => setPortalPage('agenda')}
              className="text-xs font-medium hover:underline whitespace-nowrap"
              style={{ color: portalConfig.accentColor }}
            >
              Agenda
            </button>
          </div>
          <div className="divide-y divide-slate-100">
            {items.map((evt) => {
              const dt = formatShortDate(evt.date);
              return (
                <button
                  key={evt.id}
                  type="button"
                  onClick={() => setPortalPage('agenda')}
                  className="w-full py-2.5 first:pt-0 last:pb-0 flex items-start gap-3 text-left hover:opacity-85"
                >
                  <div className="w-10 rounded-lg bg-slate-100 py-1 text-center shrink-0">
                    <p className="text-sm font-bold text-slate-900 leading-none tabular-nums">{dt.day}</p>
                    <p className="text-[10px] font-medium text-slate-500 mt-0.5">{dt.month}</p>
                  </div>
                  <div className="min-w-0">
                    <p className="text-xs font-semibold text-slate-900 line-clamp-2">{evt.title}</p>
                    <p className="text-[11px] text-slate-500 mt-0.5 truncate">
                      {evt.startTime} · {evt.unit}
                    </p>
                  </div>
                </button>
              );
            })}
          </div>
        </section>
      );
    }

    if (id === 'avisos_gestor') {
      return (
        <section key={id} className="bg-white border border-slate-200 rounded-xl p-5">
          <div className="flex items-center justify-between mb-3">
            <h2 className="font-display text-sm font-semibold text-slate-900">{title}</h2>
            <Calendar className="h-4 w-4 text-slate-400" />
          </div>
          <div className="space-y-3 text-xs text-slate-600 leading-relaxed">
            <div className="pb-3 border-b border-slate-100">
              <p className="font-semibold text-slate-900 mb-0.5">Fechamento de ponto de dezembro</p>
              <p>Lembre-se de validar ajustes e abonos até o dia 29/12 pelo Portal do Colaborador.</p>
            </div>
            <div>
              <p className="font-semibold text-slate-900 mb-0.5">Envio de metas Q1 2027</p>
              <p>Reunião de alinhamento com lideranças confirmada para 06/01 às 10h.</p>
            </div>
          </div>
        </section>
      );
    }

    return null;
  };

  return (
    <div className="space-y-6">
      {/* Greeting header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3 sm:gap-4">
        <div className="min-w-0">
          {(() => {
            const now = new Date();
            const loc = parseUnitLocation(currentUser.unit);
            const cityLabel = loc.city || currentUser.unit;
            const cityFull = loc.city && loc.state ? `${loc.city}, ${loc.state}` : cityLabel;
            const cap = (s: string) => (s ? s.charAt(0).toUpperCase() + s.slice(1) : s);
            const shortDate = cap(
              now
                .toLocaleDateString('pt-BR', { weekday: 'short', day: 'numeric', month: 'short' })
                .replace(/\./g, '')
            );
            const fullDate = cap(
              now.toLocaleDateString('pt-BR', {
                weekday: 'long',
                day: 'numeric',
                month: 'long',
                year: 'numeric',
              })
            );
            const greeting = now.getHours() < 12 ? 'Bom dia' : now.getHours() < 18 ? 'Boa tarde' : 'Boa noite';
            return (
              <>
                <h1 className="font-display text-xl sm:text-[26px] font-bold text-slate-900 tracking-tight leading-tight">
                  {greeting}, {currentUser.name.split(' ')[0]}
                </h1>
                <p className="inline-flex items-center gap-1.5 text-[11px] sm:text-xs font-medium text-slate-500/80 bg-gradient-to-r from-slate-200/60 via-slate-200/30 to-transparent pl-2 pr-4 py-0.5 rounded-md mt-1 max-w-full truncate">
                  <span className="sm:hidden">{shortDate}</span>
                  <span className="hidden sm:inline">{fullDate}</span>
                  <span aria-hidden="true" className="text-slate-300">
                    ·
                  </span>
                  <span className="sm:hidden truncate">{cityLabel}</span>
                  <span className="hidden sm:inline truncate">{cityFull}</span>
                </p>
              </>
            );
          })()}
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {carnavalCampaign && (
            <button
              type="button"
              onClick={() => {
                setActiveSocialHashtag(carnavalCampaign.contestHashtag || '#CarnavalJRCA2027');
                setPortalPage('social');
              }}
              className="px-3.5 py-2 rounded-lg bg-slate-900 text-white text-xs font-semibold hover:bg-slate-800 transition-colors whitespace-nowrap shrink-0"
            >
              Concurso de Carnaval
            </button>
          )}
          <button
            type="button"
            onClick={() => setPortalPage('mural')}
            className="px-3.5 py-2 rounded-lg border border-slate-200 bg-white text-xs font-medium text-slate-700 hover:bg-slate-50 transition-colors whitespace-nowrap shrink-0"
          >
            Comunicados pendentes
          </button>
        </div>
      </div>

      {/* Hero Banner Carousel */}
      {bannerWidget && currentBanner && (
        <section
          className="relative rounded-2xl overflow-hidden bg-slate-900 aspect-[4/3] sm:aspect-[16/7] lg:aspect-[21/8] min-h-[260px] sm:min-h-[240px]"
          onMouseEnter={() => setBannerPaused(true)}
          onMouseLeave={() => setBannerPaused(false)}
        >
          <SafeImage
            src={currentBanner.imageUrl}
            tabletSrc={currentBanner.tabletImageUrl}
            mobileSrc={currentBanner.mobileImageUrl}
            alt={currentBanner.title}
            fallbackLabel={currentBanner.title}
            className="w-full h-full object-cover"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-slate-950/85 via-slate-950/45 to-slate-950/10" />
          <div className="absolute inset-0 p-5 sm:p-8 flex flex-col justify-end max-w-2xl">
            <h2 className="font-display text-lg sm:text-2xl lg:text-[28px] font-bold text-white leading-tight [text-wrap:balance]">
              {currentBanner.title}
            </h2>
            <p className="text-xs sm:text-sm text-slate-200 mt-1.5 sm:mt-2 line-clamp-2 max-w-xl">
              {currentBanner.description}
            </p>
            <div className="mt-4 flex items-center gap-3">
              <button
                type="button"
                onClick={() => {
                  if (currentBanner.targetEventId) {
                    setAgendaFocusEventId(currentBanner.targetEventId);
                  }
                  setPortalPage(currentBanner.targetPage);
                }}
                className="inline-flex items-center gap-2 px-4 py-2 rounded-lg text-xs font-semibold bg-white text-slate-900 hover:bg-slate-100 transition-colors whitespace-nowrap shrink-0"
              >
                <span>{currentBanner.linkLabel}</span>
                <ArrowRight className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>

          {activeBanners.length > 1 && (
            <>
              <button
                type="button"
                onClick={() =>
                  setBannerIndex((prev) => (prev - 1 + activeBanners.length) % activeBanners.length)
                }
                aria-label="Banner anterior"
                className="hidden sm:flex absolute right-14 bottom-6 h-8 w-8 rounded-lg bg-slate-950/60 hover:bg-slate-950/85 text-white items-center justify-center transition-colors"
              >
                <ChevronLeft className="h-4 w-4" />
              </button>
              <button
                type="button"
                onClick={() => setBannerIndex((prev) => (prev + 1) % activeBanners.length)}
                aria-label="Próximo banner"
                className="hidden sm:flex absolute right-4 bottom-6 h-8 w-8 rounded-lg bg-slate-950/60 hover:bg-slate-950/85 text-white items-center justify-center transition-colors"
              >
                <ChevronRight className="h-4 w-4" />
              </button>
              <div className="absolute top-4 right-5 flex items-center gap-1.5">
                {activeBanners.map((b, i) => (
                  <button
                    key={b.id}
                    type="button"
                    aria-label={`Ir para banner ${i + 1}`}
                    onClick={() => setBannerIndex(i)}
                    className={`h-1.5 rounded-full transition-all ${
                      i === safeBannerIdx ? 'w-6 bg-white' : 'w-1.5 bg-white/45 hover:bg-white/75'
                    }`}
                  />
                ))}
              </div>
            </>
          )}
        </section>
      )}

      {/* Main 2-column Dashboard Grid */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
        <div className="xl:col-span-8 space-y-6 min-w-0">
          {mainWidgets.map((w) => renderMainWidget(w.id, w.title, w.maxItems))}
        </div>
        <div className="xl:col-span-4 space-y-6 min-w-0">
          {sideWidgets.map((w) => renderSideWidget(w.id, w.title, w.maxItems))}
        </div>
      </div>

      {/* Birthday Wish Modal */}
      <Modal
        open={!!birthdayTarget}
        onClose={() => setBirthdayTarget(null)}
        title={birthdayTarget ? `Enviar parabéns para ${birthdayTarget.name}` : ''}
        subtitle={birthdayTarget ? `${birthdayTarget.role} · ${birthdayTarget.unit}` : undefined}
        footer={
          <>
            <button
              type="button"
              onClick={() => setBirthdayTarget(null)}
              className="px-4 py-2 rounded-lg border border-slate-200 text-xs font-medium text-slate-700 hover:bg-slate-100"
            >
              Cancelar
            </button>
            <button
              type="button"
              onClick={() => {
                if (birthdayTarget && wishText.trim()) {
                  sendBirthdayWish(birthdayTarget.id, wishText);
                  setBirthdayTarget(null);
                }
              }}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg text-xs font-semibold text-white hover:opacity-90"
              style={{ backgroundColor: portalConfig.accentColor }}
            >
              <Send className="h-3.5 w-3.5" />
              <span>Enviar mensagem</span>
            </button>
          </>
        }
      >
        <textarea
          rows={4}
          value={wishText}
          onChange={(e) => setWishText(e.target.value)}
          className="w-full rounded-lg border border-slate-300 p-3 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-600/30 focus:border-blue-600"
          placeholder="Escreva sua mensagem de felicitações..."
        />
      </Modal>

      {/* Aniversariantes do mês Modal */}
      {(() => {
        const monthOptions = [
          { value: '01', label: 'Janeiro' },
          { value: '02', label: 'Fevereiro' },
          { value: '03', label: 'Março' },
          { value: '04', label: 'Abril' },
          { value: '05', label: 'Maio' },
          { value: '06', label: 'Junho' },
          { value: '07', label: 'Julho' },
          { value: '08', label: 'Agosto' },
          { value: '09', label: 'Setembro' },
          { value: '10', label: 'Outubro' },
          { value: '11', label: 'Novembro' },
          { value: '12', label: 'Dezembro' },
        ];
        const currentMonthLabel = monthOptions.find((m) => m.value === selectedMonth)?.label || 'Dezembro';
        const list = employees
          .filter(
            (e) =>
              e.active &&
              !e.isInstitutional &&
              e.birthday.startsWith(`${selectedMonth}-`) &&
              (monthUnitFilter === 'Todas' || e.unit === monthUnitFilter)
          )
          .sort((a, b) => a.birthday.localeCompare(b.birthday) || a.name.localeCompare(b.name));

        return (
          <Modal
            open={monthBirthdaysOpen}
            onClose={() => setMonthBirthdaysOpen(false)}
            title={`Aniversariantes de ${currentMonthLabel}`}
            subtitle={`${list.length} colaborador(es) encontrados`}
            maxWidthClass="max-w-xl"
            footer={
              <button
                type="button"
                onClick={() => setMonthBirthdaysOpen(false)}
                className="px-4 py-2 rounded-lg text-xs font-semibold text-white"
                style={{ backgroundColor: portalConfig.accentColor }}
              >
                Fechar
              </button>
            }
          >
            <div className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                <select
                  value={selectedMonth}
                  onChange={(e) => setSelectedMonth(e.target.value)}
                  aria-label="Selecionar mês"
                  className="h-9 px-2.5 rounded-lg border border-slate-200 bg-slate-50 text-xs text-slate-800 focus:outline-none focus:bg-white focus:border-blue-600"
                >
                  {monthOptions.map((m) => (
                    <option key={m.value} value={m.value}>
                      {m.label}
                    </option>
                  ))}
                </select>
                <select
                  value={monthUnitFilter}
                  onChange={(e) => setMonthUnitFilter(e.target.value)}
                  aria-label="Filtrar aniversariantes por unidade"
                  className="h-9 px-2.5 rounded-lg border border-slate-200 bg-slate-50 text-xs text-slate-800 focus:outline-none focus:bg-white focus:border-blue-600"
                >
                  <option value="Todas">Todas as unidades ({portalConfig.units.length})</option>
                  {portalConfig.units.map((u) => (
                    <option key={u} value={u}>
                      {u}
                    </option>
                  ))}
                </select>
              </div>

              {list.length === 0 ? (
                <p className="py-8 text-center text-sm text-slate-500 border border-slate-100 rounded-xl">
                  Nenhum aniversariante encontrado para este mês e unidade.
                </p>
              ) : (
                <div className="divide-y divide-slate-100 border border-slate-200 rounded-xl max-h-80 overflow-y-auto">
                  {list.slice(0, 40).map((emp) => {
                    const isToday = emp.birthday === '12-22';
                    const dayNum = emp.birthday.slice(3, 5);
                    return (
                      <div
                        key={emp.id}
                        className={`px-3.5 py-2.5 flex items-center justify-between gap-3 ${
                          isToday ? 'bg-blue-50/60' : 'hover:bg-slate-50'
                        }`}
                      >
                        <div className="flex items-center gap-3 min-w-0">
                          <span
                            className={`w-10 py-1 rounded-lg text-xs font-bold font-mono text-center tabular-nums shrink-0 ${
                              isToday
                                ? 'bg-blue-700 text-white'
                                : 'bg-slate-100 text-slate-700'
                            }`}
                          >
                            {dayNum}
                          </span>
                          <button
                            type="button"
                            onClick={() => {
                              setMonthBirthdaysOpen(false);
                              openEmployeeProfile(emp.id);
                            }}
                            className="flex items-center gap-2.5 min-w-0 text-left"
                          >
                            <Avatar employee={emp} size="sm" />
                            <div className="min-w-0">
                              <p className="text-sm font-medium text-slate-900 truncate flex items-center gap-1.5">
                                <span className="truncate">{emp.name}</span>
                                {isToday && (
                                  <span className="px-1.5 py-0.5 rounded bg-blue-700 text-white text-[9px] font-semibold shrink-0">
                                    Hoje
                                  </span>
                                )}
                              </p>
                              <p className="text-[11px] text-slate-500 truncate">{emp.unit}</p>
                            </div>
                          </button>
                        </div>
                        <button
                          type="button"
                          onClick={() => {
                            setMonthBirthdaysOpen(false);
                            setBirthdayTarget(emp);
                            setWishText(
                              `Parabéns, ${emp.name.split(' ')[0]}! Desejo muita saúde e realizações no seu novo ciclo.`
                            );
                          }}
                          className="px-2.5 py-1 rounded-md border border-slate-200 bg-white text-xs font-medium text-slate-700 hover:bg-slate-100 shrink-0 whitespace-nowrap"
                        >
                          Parabenizar
                        </button>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </Modal>
        );
      })()}
    </div>
  );
};
