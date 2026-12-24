import React, { useMemo, useState } from 'react';
import {
  ArrowRight,
  Camera,
  Check,
  Crown,
  EyeOff,
  Gift,
  Hash,
  Heart,
  MessageCircle,
  PartyPopper,
  Share2,
  Ticket,
  Trophy,
} from 'lucide-react';
import { useIntranet } from '../../context/IntranetContext';
import { CampaignKind } from '../../types/intranet';
import {
  RANKING_CRITERIA_FORMULAS,
  RANKING_CRITERIA_LABELS,
  getContestEntries,
} from '../../utils/contest';
import { SafeImage } from '../shared/SafeImage';

export const CampaignsPage: React.FC = () => {
  const {
    campaigns,
    publications,
    portalConfig,
    voteInCampaign,
    enterRaffle,
    toggleLikePublication,
    getEmployeeById,
    setPortalPage,
    setActiveSocialHashtag,
  } = useIntranet();
  const [filter, setFilter] = useState<'todas' | CampaignKind>('todas');
  const [unitFilter, setUnitFilter] = useState<string>('Todas');

  const filtered = campaigns.filter((c) => {
    if (filter !== 'todas' && c.kind !== filter) return false;
    if (unitFilter !== 'Todas') {
      const label = c.audienceLabel.toLowerCase();
      if (label.includes('todas') || label.includes('todos') || label.includes('geral') || label.includes('grupo')) {
        return true;
      }
      const shortUnit = unitFilter.split(' — ')[0].toLowerCase();
      return label.includes(unitFilter.toLowerCase()) || label.includes(shortUnit);
    }
    return true;
  });

  const contestCampaign =
    campaigns.find(
      (c) => c.contestHashtag && c.featured !== false && (c.status === 'ativa' || c.winnerEmployeeId)
    ) || campaigns.find((c) => c.contestHashtag && c.status === 'ativa');

  const allContestEntries = useMemo(
    () => getContestEntries(contestCampaign, publications),
    [publications, contestCampaign]
  );

  const contestEntries = useMemo(() => {
    if (unitFilter === 'Todas') return allContestEntries;
    return allContestEntries.filter(
      (entry) => getEmployeeById(entry.post.authorId)?.unit === unitFilter
    );
  }, [allContestEntries, unitFilter, getEmployeeById]);

  const proclaimedWinner = contestCampaign?.winnerEmployeeId
    ? getEmployeeById(contestCampaign.winnerEmployeeId)
    : undefined;

  const contestCriteria = contestCampaign?.rankingCriteria || 'curtidas';
  const showLiveRanking = contestCampaign?.showRanking !== false;

  const kindLabels: Record<CampaignKind, string> = {
    enquete: 'Enquete',
    votacao: 'Votação',
    campanha: 'Campanha',
    sorteio: 'Sorteio e Concurso',
  };

  const goParticipateWithHashtag = (hashtag: string) => {
    setActiveSocialHashtag(hashtag);
    setPortalPage('social');
  };

  return (
    <div className="space-y-6">
      {/* Featured Contest */}
      {contestCampaign && (
        <section className="rounded-2xl overflow-hidden border border-slate-200 bg-white shadow-sm animate-fade-up">
          <div className="grid grid-cols-1 lg:grid-cols-12 items-stretch">
            <div className="lg:col-span-5 relative min-h-[240px] bg-slate-950 overflow-hidden">
              {contestCampaign.imageUrl && (
                <SafeImage
                  src={contestCampaign.imageUrl}
                  alt={contestCampaign.title}
                  className="w-full h-full object-cover opacity-90"
                />
              )}
              <div className="absolute inset-0 bg-gradient-to-t from-slate-950 via-slate-950/60 to-slate-950/20" />
              <div className="absolute inset-x-0 bottom-0 p-6 text-white space-y-2">
                <div className="inline-flex items-center gap-1.5 text-xs font-semibold text-amber-300">
                  <PartyPopper className="h-4 w-4" />
                  <span>
                    Concurso em destaque · Até {contestCampaign.endDate}
                    {contestCampaign.drawDate ? ` · Apuração ${contestCampaign.drawDate}` : ''}
                  </span>
                </div>
                <h2 className="font-display text-xl sm:text-2xl font-bold leading-tight [text-wrap:balance]">
                  {contestCampaign.title}
                </h2>
                <p className="text-xs text-slate-200 leading-relaxed">
                  {contestCampaign.rulesText || contestCampaign.description}
                </p>
                <div className="pt-2 flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={() => goParticipateWithHashtag(contestCampaign.contestHashtag || '')}
                    className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-white hover:bg-slate-100 text-slate-900 text-xs font-semibold transition-all shadow-sm"
                  >
                    <Camera className="h-3.5 w-3.5" />
                    <span>Postar minha foto ({contestCampaign.contestHashtag})</span>
                  </button>
                </div>
              </div>
            </div>

            <div className="lg:col-span-7 p-5 sm:p-6 flex flex-col justify-between gap-4">
              <div>
                <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-slate-200">
                  <div className="flex items-center gap-2">
                    <Crown className="h-4 w-4 text-amber-500" />
                    <h3 className="font-display text-base font-bold text-slate-950">
                      Ranking — {RANKING_CRITERIA_LABELS[contestCriteria]}
                    </h3>
                  </div>
                  <div className="flex items-center gap-2">
                    <select
                      value={unitFilter}
                      onChange={(e) => setUnitFilter(e.target.value)}
                      aria-label="Filtrar ranking e campanhas por unidade"
                      className="h-8 px-2.5 rounded-lg border border-slate-200 bg-slate-50 text-xs text-slate-700 focus:outline-none focus:bg-white focus:border-blue-600 max-w-[220px]"
                    >
                      <option value="Todas">Todas as unidades</option>
                      {portalConfig.units.map((u) => (
                        <option key={u} value={u}>
                          {u}
                        </option>
                      ))}
                    </select>
                    <span className="text-xs text-slate-500 tabular-nums font-medium whitespace-nowrap">
                      {contestEntries.length} fotos
                    </span>
                  </div>
                </div>

                {/* Formula transparency bar */}
                <p className="text-[11px] text-slate-700 bg-slate-50 border border-slate-200 rounded-lg px-3 py-2 mt-3">
                  <strong>Cálculo do ranking:</strong> {RANKING_CRITERIA_FORMULAS[contestCriteria]}
                  {contestCampaign.maxEntriesPerUser === 1 ? ' · Limite: 1 foto por colaborador.' : ''}
                </p>

                {/* Proclaimed Winner Banner */}
                {contestCampaign?.podium && contestCampaign.podium.length > 0 ? (
                  <div className="mt-3 p-3.5 rounded-xl bg-emerald-50 border border-emerald-300 space-y-1.5">
                    <p className="text-xs font-bold text-emerald-950 inline-flex items-center gap-1.5">
                      <Trophy className="h-4 w-4 text-emerald-600" />
                      Pódio oficial
                    </p>
                    {contestCampaign.podium.map((entry) => {
                      const emp = getEmployeeById(entry.employeeId);
                      return (
                        <p key={entry.place} className="text-[11px] text-emerald-900 pl-5">
                          {entry.place}º lugar: <strong>{emp?.name}</strong>
                          {entry.prize ? ` — ${entry.prize}` : ''}
                        </p>
                      );
                    })}
                  </div>
                ) : proclaimedWinner && (
                  <div className="mt-3 p-3.5 rounded-xl bg-emerald-50 border border-emerald-300 flex items-center gap-3">
                    <div className="h-9 w-9 rounded-full bg-emerald-600 text-white flex items-center justify-center shrink-0">
                      <Trophy className="h-4 w-4" />
                    </div>
                    <div className="min-w-0">
                      <p className="text-xs font-bold text-emerald-950">
                        Vencedor oficial: {proclaimedWinner.name}
                      </p>
                      <p className="text-[11px] text-emerald-800 truncate">
                        {proclaimedWinner.unit} · Prêmio: {contestCampaign.prize}
                      </p>
                    </div>
                  </div>
                )}

                {!showLiveRanking ? (
                  <div className="mt-4 p-6 rounded-xl bg-slate-50 border border-slate-200 text-center space-y-1.5">
                    <EyeOff className="h-5 w-5 text-slate-400 mx-auto" />
                    <p className="text-sm font-semibold text-slate-800">
                      Ranking oculto até a divulgação oficial
                    </p>
                    <p className="text-xs text-slate-500">
                      As interações continuam sendo contabilizadas normalmente. Continue divulgando sua foto no Feed!
                    </p>
                  </div>
                ) : contestEntries.length === 0 ? (
                  <div className="mt-4 p-6 rounded-xl bg-slate-50 border border-slate-200 text-center text-xs text-slate-600">
                    {unitFilter === 'Todas' ? (
                      <>
                        Nenhuma foto enviada com <strong>{contestCampaign.contestHashtag}</strong> ainda. Seja o primeiro a participar!
                      </>
                    ) : (
                      <>
                        Nenhuma foto encontrada da unidade <strong>{unitFilter}</strong> neste concurso.{' '}
                        <button
                          type="button"
                          onClick={() => setUnitFilter('Todas')}
                          className="font-semibold text-blue-700 hover:underline ml-1"
                        >
                          Ver todas
                        </button>
                      </>
                    )}
                  </div>
                ) : (
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 mt-4">
                    {contestEntries.slice(0, 3).map((entry, idx) => {
                      const author = getEmployeeById(entry.post.authorId);
                      const isWinner = contestCampaign.winnerPostId === entry.post.id;
                      return (
                        <div
                          key={entry.post.id}
                          className={`rounded-xl border overflow-hidden flex flex-col bg-slate-50/80 jrca-subtle-card ${
                            isWinner
                              ? 'border-emerald-400 ring-2 ring-emerald-200'
                              : idx === 0
                              ? 'border-slate-300 ring-1 ring-slate-200'
                              : 'border-slate-200'
                          }`}
                        >
                          <div className="aspect-[4/3] w-full bg-slate-200 relative overflow-hidden">
                            {entry.post.coverImage && (
                              <SafeImage
                                src={entry.post.coverImage}
                                alt={author?.name || 'Foto concorrente'}
                              />
                            )}
                            <span
                              className={`absolute top-2 left-2 h-6 min-w-6 px-2 rounded-full text-[11px] font-bold text-white flex items-center justify-center shadow ${
                                isWinner
                                  ? 'bg-emerald-600'
                                  : idx === 0
                                  ? 'bg-slate-900'
                                  : idx === 1
                                  ? 'bg-slate-600'
                                  : 'bg-slate-500'
                              }`}
                            >
                              {isWinner ? 'Vencedor' : `${idx + 1}º`}
                            </span>
                          </div>
                          <div className="p-3 space-y-2">
                            <div className="flex items-center justify-between gap-2">
                              <div className="min-w-0">
                                <p className="text-xs font-semibold text-slate-950 truncate">
                                  {author?.name}
                                </p>
                                <p className="text-[11px] text-slate-500 truncate">
                                  {author?.unit.split(' — ')[0]}
                                </p>
                              </div>
                              <button
                                type="button"
                                onClick={() => toggleLikePublication(entry.post.id)}
                                className={`group inline-flex items-center gap-1 px-2 py-1 rounded-lg text-xs font-bold tabular-nums transition-all duration-150 hover:-translate-y-0.5 hover:shadow-sm shrink-0 ${
                                  entry.post.likedByMe
                                    ? 'bg-red-50 border border-red-200 text-red-600 hover:bg-red-100'
                                    : 'bg-white border border-slate-200 text-slate-700 hover:border-red-300 hover:bg-red-50 hover:text-red-600'
                                }`}
                              >
                                <Heart
                                  className={`h-3 w-3 transition-transform duration-150 group-hover:scale-125 ${entry.post.likedByMe ? 'fill-current animate-heart-pop' : ''}`}
                                />
                                <span>{entry.score}</span>
                              </button>
                            </div>
                            {contestCriteria !== 'curtidas' && (
                              <div className="flex items-center gap-2.5 text-[10px] text-slate-500 tabular-nums border-t border-slate-200/70 pt-1.5">
                                <span className="inline-flex items-center gap-0.5">
                                  <Heart className="h-2.5 w-2.5 text-red-500" />
                                  {entry.likes}
                                </span>
                                <span className="inline-flex items-center gap-0.5">
                                  <MessageCircle className="h-2.5 w-2.5 text-blue-600" />
                                  {entry.comments}
                                </span>
                                {contestCriteria === 'engajamento_total' && (
                                  <span className="inline-flex items-center gap-0.5">
                                    <Share2 className="h-2.5 w-2.5 text-slate-500" />
                                    {entry.shares}
                                  </span>
                                )}
                                <span className="ml-auto font-bold text-slate-800">
                                  {entry.score} pts
                                </span>
                              </div>
                            )}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>

              <div className="flex flex-wrap items-center justify-between gap-3 pt-3 border-t border-slate-200 text-xs">
                <span className="text-slate-600">
                  Prêmio: <strong className="text-slate-950">{contestCampaign.prize}</strong>
                </span>
                <button
                  type="button"
                  onClick={() => goParticipateWithHashtag(contestCampaign.contestHashtag || '')}
                  className="inline-flex items-center gap-1 font-semibold text-blue-700 hover:text-red-600 transition-colors"
                >
                  <Hash className="h-3.5 w-3.5" />
                  <span>Ver todas as fotos no Feed</span>
                  <ArrowRight className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>
          </div>
        </section>
      )}

      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
          {(['todas', 'enquete', 'votacao', 'sorteio', 'campanha'] as const).map((k) => (
            <button
              key={k}
              type="button"
              onClick={() => setFilter(k)}
              className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap shrink-0 transition-all ${
                filter === k
                  ? 'bg-slate-950 text-white shadow-sm'
                  : 'bg-white border border-slate-200 text-slate-600 hover:bg-slate-50 hover:border-blue-300'
              }`}
            >
              {k === 'todas' ? 'Todas' : kindLabels[k]}
            </button>
          ))}
        </div>
        <select
          value={unitFilter}
          onChange={(e) => setUnitFilter(e.target.value)}
          aria-label="Filtrar campanhas por unidade"
          className="h-9 px-3 rounded-lg border border-slate-200 bg-white text-xs text-slate-700 focus:outline-none focus:border-blue-600 sm:max-w-[260px]"
        >
          <option value="Todas">Todas as {portalConfig.units.length} unidades</option>
          {portalConfig.units.map((u) => (
            <option key={u} value={u}>
              {u}
            </option>
          ))}
        </select>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        {filtered.map((camp) => {
          const totalVotes = camp.options?.reduce((acc, o) => acc + o.votes, 0) || 0;
          const accentBar =
            camp.kind === 'sorteio'
              ? 'bg-slate-700'
              : camp.kind === 'campanha'
              ? 'bg-slate-900'
              : 'bg-slate-400';

          return (
            <article
              key={camp.id}
              className="bg-white border border-slate-200 rounded-2xl overflow-hidden flex flex-col jrca-subtle-card"
            >
              <div className={`h-1.5 w-full ${accentBar}`} />
              {camp.imageUrl && (
                <div className="aspect-[16/7] w-full bg-slate-100 overflow-hidden">
                  <SafeImage src={camp.imageUrl} alt={camp.title} fallbackLabel={camp.title} />
                </div>
              )}

              <div className="p-5 flex-1 flex flex-col">
                <div className="flex flex-wrap items-center gap-x-2 text-xs text-slate-500 mb-1.5">
                  <span
                    className={`font-bold ${
                      camp.kind === 'sorteio' ? 'text-red-600' : 'text-blue-700'
                    }`}
                  >
                    {camp.contestHashtag ? 'Concurso no Feed' : kindLabels[camp.kind]}
                  </span>
                  <span aria-hidden="true">·</span>
                  <span
                    className={
                      camp.status === 'ativa'
                        ? 'text-emerald-700 font-semibold'
                        : 'text-slate-500'
                    }
                  >
                    {camp.status === 'ativa'
                      ? 'Em andamento'
                      : camp.status === 'agendada'
                      ? 'Agendada'
                      : 'Encerrada'}
                  </span>
                  <span aria-hidden="true">·</span>
                  <span className="tabular-nums">
                    {camp.endDate === 'Sem prazo'
                      ? `Desde ${camp.startDate}`
                      : `${camp.startDate} até ${camp.endDate}`}
                  </span>
                </div>

                <h2 className="font-display text-lg font-bold text-slate-950 leading-snug">
                  {camp.title}
                </h2>
                <p className="text-sm text-slate-600 mt-1.5">{camp.description}</p>

                {/* Poll / Voting Options */}
                {camp.options && (
                  <div className="mt-4 space-y-2">
                    {camp.options.map((opt) => {
                      const pct = totalVotes > 0 ? Math.round((opt.votes / totalVotes) * 100) : 0;
                      const isSelected = camp.userVoteOptionId === opt.id;
                      const isOpen = camp.status === 'ativa';
                      const showResults = camp.userParticipated || camp.status === 'encerrada';
                      return (
                        <button
                          key={opt.id}
                          type="button"
                          disabled={showResults || !isOpen}
                          onClick={() => voteInCampaign(camp.id, opt.id)}
                          className={`w-full relative overflow-hidden rounded-lg border px-3.5 py-2.5 text-left text-xs transition-all ${
                            isSelected
                              ? 'border-blue-600 bg-blue-50/40'
                              : 'border-slate-200 hover:border-blue-400'
                          }`}
                        >
                          {showResults && (
                            <div
                              className="absolute inset-y-0 left-0 transition-all duration-500"
                              style={{
                                width: `${pct}%`,
                                backgroundColor: isSelected ? '#dbeafe' : '#f1f5f9',
                              }}
                            />
                          )}
                          <div className="relative flex items-center justify-between gap-3">
                            <span className="font-medium text-slate-900 flex items-center gap-1.5">
                              {isSelected && <Check className="h-3.5 w-3.5 text-blue-700 shrink-0" />}
                              {opt.label}
                            </span>
                            {showResults && (
                              <span className="font-mono tabular-nums text-slate-700 shrink-0">
                                {pct}% ({opt.votes})
                              </span>
                            )}
                          </div>
                        </button>
                      );
                    })}
                  </div>
                )}

                {/* Raffle / Contest Action */}
                {camp.kind === 'sorteio' && (
                  <div className="mt-4 p-4 rounded-xl bg-slate-50 border border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <div className="flex items-start gap-2.5">
                      <Gift className="h-4 w-4 text-red-600 shrink-0 mt-0.5" />
                      <div>
                        <p className="text-xs font-semibold text-slate-950">{camp.prize}</p>
                        <p className="text-[11px] text-slate-500">
                          {camp.contestHashtag
                            ? `Poste foto com ${camp.contestHashtag} · ${RANKING_CRITERIA_LABELS[camp.rankingCriteria || 'curtidas']}`
                            : `Público: ${camp.audienceLabel}`}
                        </p>
                      </div>
                    </div>
                    {camp.contestHashtag ? (
                      <button
                        type="button"
                        onClick={() => goParticipateWithHashtag(camp.contestHashtag!)}
                        className="px-4 py-2 rounded-lg text-xs font-semibold text-white bg-slate-900 hover:bg-slate-800 whitespace-nowrap shrink-0 transition-colors"
                      >
                        Participar no Feed
                      </button>
                    ) : camp.userParticipated ? (
                      <div className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-emerald-50 border border-emerald-200 text-xs font-semibold text-emerald-800 whitespace-nowrap shrink-0">
                        <Ticket className="h-3.5 w-3.5" />
                        <span className="font-mono">{camp.userTicket}</span>
                      </div>
                    ) : camp.status === 'encerrada' ? (
                      camp.podium && camp.podium.length > 0 ? (
                        <div className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-amber-50 border border-amber-200 text-xs font-semibold text-amber-800 whitespace-nowrap shrink-0">
                          <Trophy className="h-3.5 w-3.5" />
                          <span>
                            {camp.podium
                              .map(
                                (p) =>
                                  `${p.place}º ${getEmployeeById(p.employeeId)?.name.split(' ')[0]}`
                              )
                              .join(' · ')}
                          </span>
                        </div>
                      ) : camp.winnerEmployeeId ? (
                        <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-lg bg-amber-50 border border-amber-200 text-xs font-semibold text-amber-800 whitespace-nowrap shrink-0">
                          <Trophy className="h-3.5 w-3.5" />
                          <span>
                            Vencedor: {getEmployeeById(camp.winnerEmployeeId)?.name.split(' ')[0]}
                          </span>
                        </div>
                      ) : (
                        <span className="text-xs font-semibold text-slate-500 whitespace-nowrap shrink-0">
                          Sorteio encerrado
                        </span>
                      )
                    ) : camp.status === 'agendada' ? (
                      <span className="text-xs font-semibold text-sky-700 whitespace-nowrap shrink-0">
                        Inicia em {camp.startDate}
                      </span>
                    ) : (
                      <button
                        type="button"
                        onClick={() => enterRaffle(camp.id)}
                        className="px-4 py-2 rounded-lg text-xs font-semibold text-white whitespace-nowrap shrink-0 transition-all hover:brightness-110"
                        style={{ backgroundColor: portalConfig.accentColor }}
                      >
                        Participar do sorteio
                      </button>
                    )}
                  </div>
                )}

                {/* Pódio oficial do sorteio — estilo ranking */}
                {camp.kind === 'sorteio' &&
                  camp.status === 'encerrada' &&
                  camp.podium &&
                  camp.podium.length > 0 && (
                    <div className="mt-4 rounded-xl border border-emerald-200 bg-emerald-50/60 overflow-hidden">
                      <p className="px-4 py-2.5 text-[11px] font-bold text-emerald-900 uppercase tracking-wide border-b border-emerald-200/70">
                        Resultado oficial
                      </p>
                      <div className="divide-y divide-emerald-100">
                        {[...camp.podium]
                          .sort((a, b) => a.place - b.place)
                          .map((entry) => {
                            const emp = getEmployeeById(entry.employeeId);
                            const medals = ['🥇', '🥈', '🥉'];
                            const post = entry.postId
                              ? publications.find((p) => p.id === entry.postId)
                              : undefined;
                            return (
                              <div
                                key={entry.place}
                                className="px-4 py-2.5 flex items-center gap-3"
                              >
                                <span className="text-base leading-none w-6 text-center">
                                  {medals[entry.place - 1]}
                                </span>
                                {post?.coverImage && (
                                  <div className="h-10 w-12 rounded-md overflow-hidden bg-white shrink-0 border border-emerald-200">
                                    <SafeImage src={post.coverImage} alt={emp?.name || ''} />
                                  </div>
                                )}
                                <div className="min-w-0 flex-1">
                                  <p className="text-xs font-bold text-slate-900 truncate">
                                    {emp?.name || 'Colaborador'}
                                  </p>
                                  <p className="text-[10px] text-slate-500 truncate">
                                    {emp?.unit}
                                    {entry.ticket ? ` · ${entry.ticket}` : ''}
                                  </p>
                                </div>
                                {entry.prize && (
                                  <span className="text-[10px] font-semibold text-slate-700 whitespace-nowrap">
                                    {entry.prize}
                                  </span>
                                )}
                              </div>
                            );
                          })}
                      </div>
                    </div>
                  )}

                <div className="mt-auto pt-4 flex items-center justify-between text-xs text-slate-500">
                  <span className="tabular-nums font-medium">
                    {(camp.contestHashtag
                      ? getContestEntries(camp, publications).length
                      : camp.participantsCount
                    ).toLocaleString('pt-BR')}{' '}
                    participações
                  </span>
                  <span className="truncate ml-2">{camp.audienceLabel}</span>
                </div>
              </div>
            </article>
          );
        })}
      </div>
    </div>
  );
};
