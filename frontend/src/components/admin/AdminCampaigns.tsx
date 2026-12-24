import React, { useEffect, useMemo, useState } from 'react';
import {
  BarChart3,
  CheckCircle2,
  Crown,
  Edit3,
  Hash,
  Heart,
  Image as ImageIcon,
  MessageCircle,
  Plus,
  RotateCcw,
  Share2,
  Star,
  Ticket,
  Trash2,
  Upload,
  Trophy,
  X,
  XCircle,
} from 'lucide-react';
import { useIntranet } from '../../context/IntranetContext';
import {
  CampaignItem,
  CampaignKind,
  ContestRankingCriteria,
  FeedTopic,
  PodiumEntry,
} from '../../types/intranet';
import {
  RANKING_CRITERIA_FORMULAS,
  RANKING_CRITERIA_LABELS,
  getContestEntries,
  normalizeHashtag,
} from '../../utils/contest';
import { Modal } from '../shared/Modal';
import { SafeImage } from '../shared/SafeImage';
import { ConfettiOverlay } from '../shared/ConfettiOverlay';
import { resolveTopicHex } from '../../utils/topicColor';

const TODAY_ISO = '2026-12-22';

function brToIso(dateStr: string): string {
  const parts = dateStr.split('/');
  if (parts.length !== 3) return dateStr;
  return `${parts[2]}-${parts[1]}-${parts[0]}`;
}

function isoToBr(isoStr: string): string {
  const parts = isoStr.split('-');
  if (parts.length !== 3) return isoStr;
  return `${parts[2]}/${parts[1]}/${parts[0]}`;
}

function addDaysIso(baseIso: string, days: number): string {
  const [y, m, d] = baseIso.split('-').map(Number);
  const dt = new Date(y, m - 1, d);
  dt.setDate(dt.getDate() + days);
  const yy = dt.getFullYear();
  const mm = String(dt.getMonth() + 1).padStart(2, '0');
  const dd = String(dt.getDate()).padStart(2, '0');
  return `${yy}-${mm}-${dd}`;
}

const STATUS_META: Record<CampaignItem['status'], { label: string; className: string }> = {
  ativa: { label: 'Ativa', className: 'text-emerald-700 bg-emerald-50 border-emerald-200' },
  agendada: { label: 'Agendada', className: 'text-sky-700 bg-sky-50 border-sky-200' },
  encerrada: { label: 'Encerrada', className: 'text-slate-600 bg-slate-100 border-slate-200' },
};

const KIND_LABELS: Record<CampaignKind, string> = {
  enquete: 'Enquete',
  votacao: 'Votação',
  sorteio: 'Sorteio / Concurso',
  campanha: 'Campanha',
};

type RaffleMode = 'concurso_feed' | 'cupom';

export const AdminCampaigns: React.FC = () => {
  const {
    campaigns,
    publications,
    employees,
    portalConfig,
    saveCampaign,
    updateCampaignStatus,
    deleteCampaign,
    addFeedTopic,
    toggleFeedTopic,
    deleteFeedTopic,
    hashtagSuggestions,
    promoteHashtagSuggestion,
    dismissHashtagSuggestion,
    getEmployeeById,
  } = useIntranet();

  const [tab, setTab] = useState<'campanhas' | 'topicos'>('campanhas');
  const [editorOpen, setEditorOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [reportTargetId, setReportTargetId] = useState<string | null>(null);
  const [closeTarget, setCloseTarget] = useState<CampaignItem | null>(null);
  const [formError, setFormError] = useState('');
  const [closeOnProclaim, setCloseOnProclaim] = useState(true);
  const [drawTarget, setDrawTarget] = useState<{ camp: CampaignItem } | null>(null);
  const [drawnPlaces, setDrawnPlaces] = useState<PodiumEntry[]>([]);
  const [pendingPlace, setPendingPlace] = useState<PodiumEntry | null>(null);
  const [drawPhase, setDrawPhase] = useState<'spinning' | 'reveal' | 'done'>('spinning');
  const [drawDisplay, setDrawDisplay] = useState('');
  const [spinId, setSpinId] = useState(0);

  const [newTopic, setNewTopic] = useState({
    label: '',
    hashtag: '',
    description: '',
    color: '#1d4ed8',
  });

  const [form, setForm] = useState({
    kind: 'enquete' as CampaignKind,
    raffleMode: 'concurso_feed' as RaffleMode,
    title: '',
    description: '',
    startDateIso: TODAY_ISO,
    endDateIso: addDaysIso(TODAY_ISO, 15),
    hasEndDate: true,
    drawDateIso: addDaysIso(TODAY_ISO, 18),
    audienceLabel: 'Toda a empresa (600 colaboradores · 22 lojas)',
    prize: 'Voucher Experiência R$ 500 + Kit JRCA',
    prize2: '',
    prize3: '',
    winnerCount: 1 as 1 | 2 | 3,
    contestHashtag: '',
    autoCreateTopic: true,
    rulesText: '',
    featured: true,
    rankingCriteria: 'curtidas' as ContestRankingCriteria,
    showRanking: true,
    requirePhoto: true,
    maxEntriesPerUser: 1,
    optionsText: 'Opção A\nOpção B\nOpção C',
    imageUrl: '',
  });

  const reportTarget = reportTargetId
    ? campaigns.find((c) => c.id === reportTargetId) || null
    : null;

  const contestReportEntries = useMemo(
    () => (reportTarget?.contestHashtag ? getContestEntries(reportTarget, publications) : []),
    [reportTarget, publications]
  );

  const drawTotalPlaces = Math.min(Math.max(drawTarget?.camp.winnerCount || 1, 1), 3);
  const drawPlacePrizes = drawTarget
    ? [drawTarget.camp.prize, drawTarget.camp.prize2, drawTarget.camp.prize3]
    : [];

  const rafflePool = useMemo(() => {
    if (!drawTarget) return [] as { employeeId: string; ticket: string }[];
    const camp = drawTarget.camp;
    if (camp.participants?.length) return camp.participants;
    const pool = employees.filter((e) => e.active && !e.isInstitutional);
    const count = Math.min(camp.participantsCount || pool.length, pool.length, 250);
    return pool.slice(0, count).map((e, i) => ({
      employeeId: e.id,
      ticket: `VT-${String(1000 + i * 37).padStart(4, '0')}`,
    }));
  }, [drawTarget, employees]);

  /** Rótulos exibidos na roleta durante o giro. */
  const drawSpinLabels = useMemo(() => {
    if (!drawTarget) return [] as string[];
    const camp = drawTarget.camp;
    const used = new Set(drawnPlaces.map((p) => p.employeeId));
    if (camp.contestHashtag) {
      return getContestEntries(camp, publications)
        .map((e) => getEmployeeById(e.post.authorId)?.name?.split(' ')[0] || 'Colaborador')
        .filter((_, i, arr) => arr.indexOf(_) === i)
        .slice(0, 15);
    }
    const labels = rafflePool
      .filter((p) => !used.has(p.employeeId))
      .map((p) => p.ticket);
    return labels.length ? labels : ['VT-0000'];
  }, [drawTarget, publications, employees, getEmployeeById, drawnPlaces, rafflePool]);

  /** Escolhe o participante/lugar da rodada atual (place = currentDrawPlace). */
  const pickForPlace = (place: number): PodiumEntry | null => {
    if (!drawTarget) return null;
    const camp = drawTarget.camp;
    const used = new Set(drawnPlaces.map((p) => p.employeeId));
    const prize = drawPlacePrizes[place - 1];

    if (camp.contestHashtag) {
      // ranking: place 3 = 3ª melhor, place 1 = melhor
      const ranked = getContestEntries(camp, publications).filter(
        (e) => !used.has(e.post.authorId)
      );
      const pick = ranked[place - 1];
      if (!pick) return null;
      return {
        place: place as 1 | 2 | 3,
        employeeId: pick.post.authorId,
        postId: pick.post.id,
        prize,
      };
    }

    const eligible = rafflePool.filter((p) => !used.has(p.employeeId));
    if (!eligible.length) return null;
    const pick = eligible[Math.floor(Math.random() * eligible.length)];
    return {
      place: place as 1 | 2 | 3,
      employeeId: pick.employeeId,
      ticket: pick.ticket,
      prize,
    };
  };

  useEffect(() => {
    if (!drawTarget || drawPhase !== 'spinning') return;
    const place = drawTotalPlaces - drawnPlaces.length;
    if (place < 1) {
      setDrawPhase('done');
      return;
    }
    const pick = pickForPlace(place);
    if (!pick) {
      setDrawPhase('done');
      return;
    }
    const labels = drawSpinLabels.length ? drawSpinLabels : ['-'];
    let cancelled = false;
    const spin = async () => {
      const start = Date.now();
      const duration = 2800;
      const pickLabel = drawTarget.camp.contestHashtag
        ? getEmployeeById(pick.employeeId)?.name?.split(' ')[0] || 'Colaborador'
        : pick.ticket || 'VT-0000';
      while (!cancelled && Date.now() - start < duration) {
        const elapsed = Date.now() - start;
        const delay = 55 + Math.pow(elapsed / duration, 2) * 280;
        setDrawDisplay(labels[Math.floor(Math.random() * labels.length)]);
        await new Promise((r) => setTimeout(r, delay));
      }
      if (cancelled) return;
      setDrawDisplay(pickLabel);
      await new Promise((r) => setTimeout(r, 600));
      if (cancelled) return;
      setPendingPlace(pick);
      setDrawPhase('reveal');
    };
    spin();
    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [drawTarget, drawPhase, spinId]);

  const openDraw = (camp: CampaignItem) => {
    if (camp.kind !== 'sorteio') {
      saveCampaign({ ...camp, status: 'encerrada' });
      setCloseTarget(null);
      return;
    }
    setDrawnPlaces([]);
    setPendingPlace(null);
    setDrawPhase('spinning');
    setDrawDisplay('');
    setSpinId((s) => s + 1);
    setDrawTarget({ camp });
    setCloseTarget(null);
  };

  const confirmDrawnPlace = () => {
    if (!pendingPlace) return;
    const next = [...drawnPlaces, pendingPlace];
    setDrawnPlaces(next);
    setPendingPlace(null);
    if (next.length >= drawTotalPlaces) {
      setDrawPhase('done');
    } else {
      setDrawPhase('spinning');
      setSpinId((s) => s + 1);
    }
  };

  const rerollDrawnPlace = () => {
    setPendingPlace(null);
    setDrawPhase('spinning');
    setSpinId((s) => s + 1);
  };

  const announceDrawnPodium = () => {
    if (!drawTarget) return;
    const podium = [...drawnPlaces].sort((a, b) => a.place - b.place);
    if (!podium.length) return;
    saveCampaign({
      ...drawTarget.camp,
      winnerPostId: podium[0].postId,
      winnerEmployeeId: podium[0].employeeId,
      podium,
      status: 'encerrada',
    });
    setDrawTarget(null);
    setDrawnPlaces([]);
    setPendingPlace(null);
  };

  const openCreate = (presetKind: CampaignKind = 'enquete') => {
    setEditingId(null);
    setFormError('');
    setForm({
      kind: presetKind,
      raffleMode: 'concurso_feed',
      title: '',
      description: '',
      startDateIso: TODAY_ISO,
      endDateIso: addDaysIso(TODAY_ISO, 15),
      hasEndDate: true,
      drawDateIso: addDaysIso(TODAY_ISO, 18),
      audienceLabel: 'Toda a empresa (600 colaboradores · 22 lojas)',
      prize: 'Voucher Experiência R$ 500 + Kit JRCA',
      prize2: '',
      prize3: '',
      winnerCount: 1,
      contestHashtag: presetKind === 'sorteio' ? '#ConcursoJRCA' : '',
      autoCreateTopic: true,
      rulesText:
        presetKind === 'sorteio'
          ? 'Poste uma foto real na Rede Social utilizando a hashtag oficial do concurso. A classificação segue a fórmula definida pelo DP.'
          : '',
      featured: presetKind === 'sorteio',
      rankingCriteria: 'curtidas',
      showRanking: true,
      requirePhoto: true,
      maxEntriesPerUser: 1,
      optionsText: 'Opção A\nOpção B\nOpção C',
      imageUrl: '',
    });
    setEditorOpen(true);
  };

  const openEdit = (camp: CampaignItem) => {
    setEditingId(camp.id);
    setFormError('');
    const isContest = Boolean(camp.contestHashtag);
    setForm({
      kind: camp.kind,
      raffleMode: isContest ? 'concurso_feed' : 'cupom',
      title: camp.title,
      description: camp.description,
      startDateIso: brToIso(camp.startDate),
      endDateIso: camp.endDate === 'Sem prazo' ? addDaysIso(TODAY_ISO, 15) : brToIso(camp.endDate),
      hasEndDate: camp.endDate !== 'Sem prazo',
      drawDateIso: camp.drawDate ? brToIso(camp.drawDate) : addDaysIso(TODAY_ISO, 18),
      audienceLabel: camp.audienceLabel,
      prize: camp.prize || '',
      prize2: camp.prize2 || '',
      prize3: camp.prize3 || '',
      winnerCount: (camp.winnerCount || (camp.podium?.length ?? 1)) as 1 | 2 | 3,
      contestHashtag: camp.contestHashtag || '',
      autoCreateTopic: false,
      rulesText: camp.rulesText || '',
      featured: camp.featured ?? isContest,
      rankingCriteria: camp.rankingCriteria || 'curtidas',
      showRanking: camp.showRanking !== false,
      requirePhoto: camp.requirePhoto !== false,
      maxEntriesPerUser: camp.maxEntriesPerUser ?? 1,
      optionsText: camp.options ? camp.options.map((o) => o.label).join('\n') : '',
      imageUrl: camp.imageUrl || '',
    });
    setEditorOpen(true);
  };

  const handleToggleFeatured = (camp: CampaignItem) => {
    saveCampaign({
      ...camp,
      featured: !camp.featured,
    });
  };

  const handleProclaimWinner = (camp: CampaignItem, postId: string, employeeId: string) => {
    saveCampaign({
      ...camp,
      winnerPostId: postId,
      winnerEmployeeId: employeeId,
      podium: [
        {
          place: 1,
          employeeId,
          postId,
          prize: camp.prize,
        },
        ...(camp.podium?.slice(1) || []),
      ],
      status: closeOnProclaim ? 'encerrada' : camp.status,
    });
  };

  const drawPodium = (camp: CampaignItem): PodiumEntry[] => {
    const count = Math.min(Math.max(camp.winnerCount || 1, 1), 3);
    const prizes = [camp.prize, camp.prize2, camp.prize3];
    const podium: PodiumEntry[] = [];
    const used = new Set<string>();

    if (camp.contestHashtag) {
      for (const entry of getContestEntries(camp, publications)) {
        if (podium.length >= count) break;
        if (used.has(entry.post.authorId)) continue;
        used.add(entry.post.authorId);
        podium.push({
          place: (podium.length + 1) as 1 | 2 | 3,
          employeeId: entry.post.authorId,
          postId: entry.post.id,
          prize: prizes[podium.length],
        });
      }
    }

    if (podium.length < count) {
      const pool = employees.filter(
        (e) => e.active && !e.isInstitutional && !used.has(e.id)
      );
      const shuffled = [...pool].sort(() => Math.random() - 0.5);
      for (const emp of shuffled) {
        if (podium.length >= count) break;
        podium.push({
          place: (podium.length + 1) as 1 | 2 | 3,
          employeeId: emp.id,
          prize: prizes[podium.length],
        });
      }
    }
    return podium;
  };

  const handleProclaimPodium = (camp: CampaignItem) => {
    const podium = drawPodium(camp);
    if (!podium.length) return;
    saveCampaign({
      ...camp,
      winnerPostId: podium[0].postId,
      winnerEmployeeId: podium[0].employeeId,
      podium,
      status: closeOnProclaim ? 'encerrada' : camp.status,
    });
  };

  const handleClearWinner = (camp: CampaignItem) => {
    saveCampaign({
      ...camp,
      winnerPostId: undefined,
      winnerEmployeeId: undefined,
      podium: undefined,
    });
  };

  const handleCampaignImageUpload = (file: File | undefined) => {
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      setFormError('Selecione um arquivo de imagem (PNG, JPG ou WebP).');
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      setForm((f) => ({ ...f, imageUrl: String(reader.result || '') }));
      setFormError('');
    };
    reader.readAsDataURL(file);
  };

  const handleSave = () => {
    if (!form.title.trim()) {
      setFormError('Informe um título ou pergunta para a campanha.');
      return;
    }
    if (form.hasEndDate && form.endDateIso < form.startDateIso) {
      setFormError('O prazo final de encerramento deve ser igual ou posterior à data de início.');
      return;
    }

    const isRaffle = form.kind === 'sorteio';
    const isContestFeed = isRaffle && form.raffleMode === 'concurso_feed';
    const cleanTag = isContestFeed ? normalizeHashtag(form.contestHashtag) : '';

    if (isContestFeed && !cleanTag) {
      setFormError('Para concurso no Feed, informe a hashtag obrigatória (ex.: #CarnavalJRCA2027).');
      return;
    }

    setFormError('');

    const isPoll = form.kind === 'enquete' || form.kind === 'votacao';
    const existing = editingId ? campaigns.find((c) => c.id === editingId) : undefined;

    let computedStatus: CampaignItem['status'] = existing?.status || 'ativa';
    if (form.startDateIso > TODAY_ISO) {
      computedStatus = 'agendada';
    } else if (form.hasEndDate && form.endDateIso < TODAY_ISO) {
      computedStatus = 'encerrada';
    } else if (!existing) {
      computedStatus = 'ativa';
    }

    const parsedOptions = isPoll
      ? form.optionsText
          .split('\n')
          .map((l) => l.trim())
          .filter(Boolean)
          .map((label, i) => {
            const match = existing?.options?.[i];
            return {
              id: match?.id || `opt-${Date.now()}-${i}`,
              label,
              votes: match?.votes || 0,
            };
          })
      : undefined;

    // Auto-create topic in Social Feed when DP enables it
    if (isContestFeed && form.autoCreateTopic && cleanTag) {
      const existsTopic = portalConfig.feedTopics.some(
        (t) => t.hashtag.toLowerCase() === cleanTag.toLowerCase()
      );
      if (!existsTopic) {
        addFeedTopic({
          label: form.title.trim().slice(0, 32),
          hashtag: cleanTag,
          description: form.rulesText.trim() || `Participe do concurso oficial usando ${cleanTag}.`,
          color: 'red',
          active: true,
        });
      }
    }

    saveCampaign({
      id: existing?.id || `camp-${Date.now()}`,
      kind: form.kind,
      title: form.title.trim(),
      description: form.description.trim(),
      imageUrl: form.imageUrl.trim() || existing?.imageUrl,
      startDate: isoToBr(form.startDateIso),
      endDate: form.hasEndDate ? isoToBr(form.endDateIso) : 'Sem prazo',
      drawDate: isRaffle && form.drawDateIso ? isoToBr(form.drawDateIso) : undefined,
      status: computedStatus,
      audienceLabel: form.audienceLabel.trim() || 'Toda a empresa',
      participantsCount: existing?.participantsCount || 0,
      userParticipated: existing?.userParticipated || false,
      userVoteOptionId: existing?.userVoteOptionId,
      userTicket: existing?.userTicket,
      prize: isRaffle ? form.prize.trim() : undefined,
      prize2: isRaffle && form.winnerCount >= 2 ? form.prize2.trim() || undefined : undefined,
      prize3: isRaffle && form.winnerCount >= 3 ? form.prize3.trim() || undefined : undefined,
      winnerCount: isRaffle ? form.winnerCount : undefined,
      contestHashtag: isContestFeed ? cleanTag : undefined,
      rulesText: isRaffle ? form.rulesText.trim() || undefined : undefined,
      featured: form.featured,
      rankingCriteria: isContestFeed ? form.rankingCriteria : undefined,
      showRanking: isContestFeed ? form.showRanking : undefined,
      requirePhoto: isContestFeed ? form.requirePhoto : undefined,
      maxEntriesPerUser: isContestFeed ? form.maxEntriesPerUser : undefined,
      winnerPostId: existing?.winnerPostId,
      winnerEmployeeId: existing?.winnerEmployeeId,
      podium: existing?.podium,
      options: parsedOptions,
    });
    setEditorOpen(false);
    setEditingId(null);
  };

  return (
    <div className="space-y-6">
      <div className="bg-white rounded-2xl p-5 sm:p-6 border border-slate-200">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h1 className="font-display text-2xl font-bold text-slate-900 tracking-tight">
              Campanhas, enquetes e concursos
            </h1>
            <p className="text-sm text-slate-600 mt-1">
              Crie sorteios por cupom ou concursos de foto no Feed com hashtag, destaque, fórmula de ranking e apuração oficial.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => openCreate('sorteio')}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-semibold text-white bg-slate-900 hover:bg-slate-800 transition-colors whitespace-nowrap"
            >
              <Crown className="h-3.5 w-3.5 text-amber-400" />
              <span>Novo concurso / sorteio</span>
            </button>
            <button
              type="button"
              onClick={() => openCreate('enquete')}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-semibold text-slate-800 bg-white border border-slate-300 hover:bg-slate-50 transition-colors whitespace-nowrap"
            >
              <Plus className="h-3.5 w-3.5" />
              <span>Nova enquete</span>
            </button>
          </div>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex flex-wrap items-center gap-2">
        <button
          type="button"
          onClick={() => setTab('campanhas')}
          className={`px-4 py-2 rounded-xl text-xs sm:text-sm font-semibold transition-all whitespace-nowrap ${
            tab === 'campanhas'
              ? 'bg-slate-950 text-white shadow-sm'
              : 'bg-white border border-slate-200 text-slate-600 hover:text-slate-950 hover:border-blue-300'
          }`}
        >
          Campanhas, enquetes e sorteios ({campaigns.length})
        </button>
        <button
          type="button"
          onClick={() => setTab('topicos')}
          className={`px-4 py-2 rounded-xl text-xs sm:text-sm font-semibold transition-all whitespace-nowrap inline-flex items-center gap-1.5 ${
            tab === 'topicos'
              ? 'bg-slate-900 text-white shadow-sm'
              : 'bg-white border border-slate-200 text-slate-600 hover:text-slate-950 hover:border-slate-300'
          }`}
        >
          <Hash className="h-3.5 w-3.5" />
          <span>Tópicos da Rede Social ({portalConfig.feedTopics.length})</span>
        </button>
      </div>

      {tab === 'topicos' ? (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          <section className="lg:col-span-5 bg-white border border-slate-200 rounded-2xl overflow-hidden shadow-sm">
            <div className="bg-slate-50 px-5 py-4 border-b border-slate-200">
              <h2 className="font-display text-base font-bold text-slate-900">
                Criar tópico na Rede Social
              </h2>
              <p className="text-xs text-slate-600 mt-0.5">
                Tópicos ficam disponíveis como atalhos clicáveis no compositor e no filtro lateral do Feed.
              </p>
            </div>
            <div className="p-5 space-y-3">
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
                    placeholder="#DiaDasMaesJRCA"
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
                <label className="block text-xs font-medium text-slate-700 mb-1">Orientação para os colaboradores</label>
                <textarea
                  rows={2}
                  value={newTopic.description}
                  onChange={(e) => setNewTopic({ ...newTopic, description: e.target.value })}
                  placeholder="Explique como participar usando esta hashtag..."
                  className="w-full p-2.5 rounded-lg border border-slate-300 text-xs focus:outline-none focus:border-blue-600"
                />
              </div>
              <button
                type="button"
                disabled={!newTopic.label.trim() || !newTopic.hashtag.trim()}
                onClick={() => {
                  addFeedTopic({ ...newTopic, active: true });
                  setNewTopic({ label: '', hashtag: '', description: '', color: '#1d4ed8' });
                }}
                className="w-full py-2.5 rounded-lg text-xs font-semibold text-white bg-blue-700 hover:bg-blue-800 disabled:opacity-40 transition-colors"
              >
                Adicionar tópico ao Feed
              </button>
            </div>
          </section>

          <section className="lg:col-span-7 bg-white border border-slate-200 rounded-2xl overflow-hidden shadow-sm">
            <div className="px-5 py-3.5 bg-slate-950 text-white flex items-center justify-between">
              <span className="text-xs font-semibold">Tópicos cadastrados</span>
              <span className="text-[11px] text-slate-300 tabular-nums">
                {portalConfig.feedTopics.filter((t) => t.active).length} ativos
              </span>
            </div>
            <div className="divide-y divide-slate-100">
              {portalConfig.feedTopics.map((topic) => (
                <div key={topic.id} className="p-4 flex items-center justify-between gap-4 hover:bg-slate-50">
                  <div className="min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span
                        className="h-2.5 w-2.5 rounded-full shrink-0"
                        style={{ backgroundColor: resolveTopicHex(topic.color) }}
                      />
                      <span className="text-sm font-semibold text-slate-950">{topic.label}</span>
                      <span
                        className="font-mono text-xs font-semibold"
                        style={{ color: resolveTopicHex(topic.color) }}
                      >
                        {topic.hashtag}
                      </span>
                    </div>
                    <p className="text-xs text-slate-500 mt-0.5">{topic.description}</p>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <button
                      type="button"
                      onClick={() => toggleFeedTopic(topic.id)}
                      className={`text-xs font-semibold px-2.5 py-1 rounded-md border ${
                        topic.active
                          ? 'text-emerald-700 bg-emerald-50 border-emerald-200'
                          : 'text-slate-500 bg-slate-100 border-slate-200'
                      }`}
                    >
                      {topic.active ? 'Ativo' : 'Pausado'}
                    </button>
                    <button
                      type="button"
                      onClick={() => deleteFeedTopic(topic.id)}
                      aria-label="Excluir tópico"
                      className="p-1.5 rounded text-slate-400 hover:text-red-700 hover:bg-red-50"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </div>
              ))}
            </div>

            {hashtagSuggestions.length > 0 && (
              <div className="border-t border-slate-200 p-4 space-y-2">
                <div>
                  <p className="text-xs font-semibold text-slate-800">
                    Hashtags sugeridas pelos colaboradores ({hashtagSuggestions.length})
                  </p>
                  <p className="text-[11px] text-slate-500 mt-0.5">
                    Hashtags usadas nos posts que ainda não são tópicos oficiais.
                  </p>
                </div>
                <div className="divide-y divide-slate-100 rounded-xl border border-slate-200">
                  {hashtagSuggestions.map((s) => (
                    <div key={s.tag} className="px-3 py-2.5 flex items-center justify-between gap-3">
                      <div className="min-w-0">
                        <span className="font-mono text-xs font-semibold text-slate-800">{s.tag}</span>
                        <span className="text-[11px] text-slate-500 ml-2">usada {s.count}x</span>
                      </div>
                      <div className="flex items-center gap-1.5 shrink-0">
                        <button
                          type="button"
                          onClick={() => promoteHashtagSuggestion(s.tag)}
                          className="px-2.5 py-1 rounded-md text-[11px] font-semibold text-white"
                          style={{ backgroundColor: portalConfig.accentColor }}
                        >
                          Virar tópico
                        </button>
                        <button
                          type="button"
                          onClick={() => dismissHashtagSuggestion(s.tag)}
                          className="p-1.5 rounded text-slate-400 hover:text-slate-700 hover:bg-slate-100"
                          aria-label={`Ignorar ${s.tag}`}
                        >
                          <X className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </section>
        </div>
      ) : (
        <div className="bg-white border border-slate-200 rounded-2xl overflow-hidden shadow-sm">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="text-xs">
                  <th className="py-3.5 px-4">Título</th>
                  <th className="py-3.5 px-4">Modalidade</th>
                  <th className="py-3.5 px-4">Período / Prazo</th>
                  <th className="py-3.5 px-4">Critério</th>
                  <th className="py-3.5 px-4 text-right">Partic.</th>
                  <th className="py-3.5 px-4">Status</th>
                  <th className="py-3.5 px-4 text-right">Ações</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-sm">
                {campaigns.map((camp) => {
                  const statusInfo = STATUS_META[camp.status];
                  const isContest = Boolean(camp.contestHashtag);
                  const liveCount = isContest
                    ? getContestEntries(camp, publications).length
                    : camp.participantsCount;
                  const winner = camp.winnerEmployeeId
                    ? getEmployeeById(camp.winnerEmployeeId)
                    : undefined;

                  return (
                    <tr key={camp.id} className="hover:bg-blue-50/40 transition-colors">
                      <td className="py-3.5 px-4 max-w-xs">
                        <div className="flex items-start gap-2">
                          <button
                            type="button"
                            onClick={() => handleToggleFeatured(camp)}
                            title={camp.featured ? 'Remover destaque' : 'Colocar em destaque'}
                            className={`mt-0.5 shrink-0 transition-colors ${
                              camp.featured
                                ? 'text-amber-500 hover:text-amber-600'
                                : 'text-slate-300 hover:text-amber-400'
                            }`}
                          >
                            <Star className={`h-4 w-4 ${camp.featured ? 'fill-current' : ''}`} />
                          </button>
                          <div className="min-w-0">
                            <p className="font-semibold text-slate-950 truncate">{camp.title}</p>
                            <div className="flex flex-wrap items-center gap-2 mt-0.5 text-[11px] text-slate-500">
                              {camp.featured && (
                                <span className="font-semibold text-amber-700">Em destaque</span>
                              )}
                              {camp.contestHashtag && (
                                <span className="font-mono font-semibold text-red-600">
                                  {camp.contestHashtag}
                                </span>
                              )}
                              {winner && (
                                <span className="font-semibold text-emerald-700 inline-flex items-center gap-1">
                                  <Trophy className="h-3 w-3" />
                                  {winner.name.split(' ').slice(0, 2).join(' ')}
                                </span>
                              )}
                            </div>
                          </div>
                        </div>
                      </td>
                      <td className="py-3.5 px-4 text-xs text-slate-700 whitespace-nowrap font-medium">
                        {isContest ? 'Concurso no Feed' : KIND_LABELS[camp.kind]}
                      </td>
                      <td className="py-3.5 px-4 text-xs text-slate-600 tabular-nums whitespace-nowrap">
                        {camp.startDate} – {camp.endDate}
                      </td>
                      <td className="py-3.5 px-4 text-xs text-slate-600 whitespace-nowrap">
                        {isContest
                          ? RANKING_CRITERIA_LABELS[camp.rankingCriteria || 'curtidas']
                          : camp.options
                          ? 'Múltipla escolha'
                          : camp.kind === 'sorteio'
                          ? 'Cupom aleatório'
                          : 'Participação'}
                      </td>
                      <td className="py-3.5 px-4 text-right font-mono text-xs tabular-nums font-semibold text-slate-900">
                        {liveCount}
                      </td>
                      <td className="py-3.5 px-4 whitespace-nowrap">
                        <span
                          className={`inline-flex px-2 py-0.5 rounded-md border text-[11px] font-semibold ${statusInfo.className}`}
                        >
                          {statusInfo.label}
                        </span>
                      </td>
                      <td className="py-3.5 px-4 text-right whitespace-nowrap">
                        <div className="inline-flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() => setReportTargetId(camp.id)}
                            className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-semibold transition-colors ${
                              isContest
                                ? 'bg-red-50 text-red-700 hover:bg-red-100'
                                : 'bg-blue-50 text-blue-700 hover:bg-blue-100'
                            }`}
                          >
                            {isContest ? (
                              <Crown className="h-3.5 w-3.5" />
                            ) : (
                              <BarChart3 className="h-3.5 w-3.5" />
                            )}
                            <span>{isContest ? 'Ranking' : 'Resultados'}</span>
                          </button>

                          {camp.status === 'ativa' && (
                            <button
                              type="button"
                              onClick={() => setCloseTarget(camp)}
                              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-semibold text-amber-700 hover:bg-amber-50"
                            >
                              <XCircle className="h-3.5 w-3.5" />
                              <span>Encerrar</span>
                            </button>
                          )}

                          {camp.status === 'encerrada' && (
                            <button
                              type="button"
                              onClick={() => updateCampaignStatus(camp.id, 'ativa')}
                              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-semibold text-emerald-700 hover:bg-emerald-50"
                            >
                              <RotateCcw className="h-3.5 w-3.5" />
                              <span>Reabrir</span>
                            </button>
                          )}

                          <button
                            type="button"
                            onClick={() => openEdit(camp)}
                            aria-label="Editar campanha e regras"
                            title="Editar campanha e regras"
                            className="p-1.5 rounded text-slate-500 hover:text-slate-950 hover:bg-slate-100"
                          >
                            <Edit3 className="h-4 w-4" />
                          </button>

                          <button
                            type="button"
                            onClick={() => deleteCampaign(camp.id)}
                            aria-label="Excluir campanha"
                            title="Excluir"
                            className="p-1.5 rounded text-slate-400 hover:text-red-700 hover:bg-red-50"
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
      )}

      {/* Create / Edit Modal */}
      <Modal
        open={editorOpen}
        onClose={() => {
          setEditorOpen(false);
          setEditingId(null);
        }}
        title={editingId ? 'Editar campanha, concurso ou regras' : 'Criar campanha, enquete ou concurso'}
        subtitle="Configure modalidade, destaque no portal, fórmula de ranking, hashtag e prazos."
        maxWidthClass="max-w-2xl"
        footer={
          <>
            <button
              type="button"
              onClick={() => {
                setEditorOpen(false);
                setEditingId(null);
              }}
              className="px-4 py-2 rounded-lg border border-slate-300 bg-white text-xs font-medium text-slate-700 hover:bg-slate-50"
            >
              Cancelar
            </button>
            <button
              type="button"
              onClick={handleSave}
              className="px-4 py-2 rounded-lg text-xs font-semibold text-white bg-blue-700 hover:bg-blue-800 shadow-sm"
            >
              {editingId ? 'Salvar alterações' : 'Publicar ação'}
            </button>
          </>
        }
      >
        <div className="space-y-4">
          {formError && (
            <div className="p-3 rounded-lg bg-red-50 border border-red-200 text-xs font-medium text-red-700">
              {formError}
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Tipo da ação</label>
              <select
                value={form.kind}
                onChange={(e) => setForm({ ...form, kind: e.target.value as CampaignKind })}
                className="w-full h-9 px-2.5 rounded-lg border border-slate-300 text-xs bg-white focus:outline-none focus:border-blue-600"
              >
                <option value="enquete">Enquete rápida</option>
                <option value="votacao">Votação</option>
                <option value="sorteio">Sorteio / Concurso de fotos</option>
                <option value="campanha">Campanha institucional</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Público-alvo</label>
              <input
                type="text"
                value={form.audienceLabel}
                onChange={(e) => setForm({ ...form, audienceLabel: e.target.value })}
                className="w-full h-9 px-3 rounded-lg border border-slate-300 text-xs focus:outline-none focus:border-blue-600"
              />
            </div>
          </div>

          {/* Raffle / Contest Mode Selector */}
          {form.kind === 'sorteio' && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              <button
                type="button"
                onClick={() => setForm({ ...form, raffleMode: 'concurso_feed' })}
                className={`p-3 rounded-xl border text-left transition-all ${
                  form.raffleMode === 'concurso_feed'
                    ? 'border-slate-800 bg-slate-100 ring-1 ring-slate-300'
                    : 'border-slate-200 bg-white hover:border-slate-300'
                }`}
              >
                <p className="text-xs font-bold text-slate-950 flex items-center gap-1.5">
                  <Crown className="h-3.5 w-3.5 text-amber-500" />
                  Concurso no Feed (ranking por #hashtag)
                </p>
                <p className="text-[11px] text-slate-600 mt-0.5">
                  Colaborador posta foto com #hashtag; ranking é calculado automaticamente pelas interações.
                </p>
              </button>
              <button
                type="button"
                onClick={() => setForm({ ...form, raffleMode: 'cupom' })}
                className={`p-3 rounded-xl border text-left transition-all ${
                  form.raffleMode === 'cupom'
                    ? 'border-slate-800 bg-slate-100 ring-1 ring-slate-300'
                    : 'border-slate-200 bg-white hover:border-slate-300'
                }`}
              >
                <p className="text-xs font-bold text-slate-950">Sorteio por cupom</p>
                <p className="text-[11px] text-slate-600 mt-0.5">
                  Colaborador clica em participar e recebe número de cupom único para o sorteio.
                </p>
              </button>
            </div>
          )}

          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">Título / Pergunta</label>
            <input
              type="text"
              value={form.title}
              onChange={(e) => setForm({ ...form, title: e.target.value })}
              placeholder={
                form.kind === 'sorteio'
                  ? 'Ex.: Concurso de Melhor Fantasia de Carnaval 2027'
                  : 'Ex.: Qual data você prefere para o workshop de janeiro?'
              }
              className="w-full h-9 px-3 rounded-lg border border-slate-300 text-sm focus:outline-none focus:border-blue-600"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">Descrição</label>
            <textarea
              rows={2}
              value={form.description}
              onChange={(e) => setForm({ ...form, description: e.target.value })}
              className="w-full p-2.5 rounded-lg border border-slate-300 text-sm focus:outline-none focus:border-blue-600"
            />
          </div>

          {/* Campaign image */}
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">
              Imagem da campanha <span className="font-normal text-slate-400">(opcional)</span>
            </label>
            <div className="flex items-center gap-3">
              {form.imageUrl ? (
                <div className="h-16 w-24 rounded-lg overflow-hidden bg-slate-100 border border-slate-200 shrink-0">
                  <SafeImage src={form.imageUrl} alt="Imagem da campanha" />
                </div>
              ) : (
                <div className="h-16 w-24 rounded-lg border border-dashed border-slate-300 bg-slate-50 flex items-center justify-center text-slate-300 shrink-0">
                  <ImageIcon className="h-5 w-5" />
                </div>
              )}
              <div className="flex flex-col gap-1.5">
                <label className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-300 bg-white text-xs font-medium text-slate-700 hover:bg-slate-50 cursor-pointer w-fit">
                  <Upload className="h-3.5 w-3.5" />
                  <span>{form.imageUrl ? 'Trocar imagem' : 'Enviar imagem'}</span>
                  <input
                    type="file"
                    accept="image/*"
                    className="hidden"
                    onChange={(e) => {
                      handleCampaignImageUpload(e.target.files?.[0]);
                      e.target.value = '';
                    }}
                  />
                </label>
                {form.imageUrl && (
                  <button
                    type="button"
                    onClick={() => setForm({ ...form, imageUrl: '' })}
                    className="text-[11px] text-slate-400 hover:text-rose-600 text-left"
                  >
                    Remover imagem
                  </button>
                )}
                <p className="text-[10px] text-slate-400">
                  Exibida no card da campanha no portal. JPG, PNG ou WebP.
                </p>
              </div>
            </div>
          </div>

          {/* Highlight toggle */}
          <label className="flex items-center gap-2.5 p-3 rounded-xl bg-amber-50/70 border border-amber-200 cursor-pointer">
            <input
              type="checkbox"
              checked={form.featured}
              onChange={(e) => setForm({ ...form, featured: e.target.checked })}
              className="rounded border-amber-400 text-amber-600"
            />
            <Star className={`h-4 w-4 shrink-0 ${form.featured ? 'text-amber-500 fill-current' : 'text-amber-400'}`} />
            <div className="min-w-0">
              <p className="text-xs font-semibold text-slate-900">Destacar no Portal e na Rede Social</p>
              <p className="text-[11px] text-slate-600">
                Exibe esta ação em destaque no topo de Campanhas e no card de ranking ao vivo do Feed.
              </p>
            </div>
          </label>

          {/* Raffle / Contest Mechanics */}
          {form.kind === 'sorteio' && (
            <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-3">
              <p className="text-xs font-bold text-slate-950">
                Funcionamento, premiação e regras do {form.raffleMode === 'concurso_feed' ? 'concurso' : 'sorteio'}
              </p>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="block text-[11px] font-medium text-slate-600 mb-1">
                    Nº de vencedores
                  </label>
                  <select
                    value={form.winnerCount}
                    onChange={(e) =>
                      setForm({ ...form, winnerCount: Number(e.target.value) as 1 | 2 | 3 })
                    }
                    className="w-full h-9 px-2.5 rounded-lg border border-slate-300 bg-white text-xs"
                  >
                    <option value={1}>1º lugar</option>
                    <option value={2}>1º e 2º lugares</option>
                    <option value={3}>Pódio completo (1º–3º)</option>
                  </select>
                </div>
                <div>
                  <label className="block text-[11px] font-medium text-slate-600 mb-1">
                    Prêmio — 1º lugar
                  </label>
                  <input
                    type="text"
                    value={form.prize}
                    onChange={(e) => setForm({ ...form, prize: e.target.value })}
                    className="w-full h-9 px-3 rounded-lg border border-slate-300 bg-white text-xs"
                  />
                </div>
                {form.winnerCount >= 2 && (
                  <div>
                    <label className="block text-[11px] font-medium text-slate-600 mb-1">
                      Prêmio — 2º lugar
                    </label>
                    <input
                      type="text"
                      value={form.prize2}
                      onChange={(e) => setForm({ ...form, prize2: e.target.value })}
                      placeholder="Ex.: Voucher R$ 200"
                      className="w-full h-9 px-3 rounded-lg border border-slate-300 bg-white text-xs"
                    />
                  </div>
                )}
                {form.winnerCount >= 3 && (
                  <div>
                    <label className="block text-[11px] font-medium text-slate-600 mb-1">
                      Prêmio — 3º lugar
                    </label>
                    <input
                      type="text"
                      value={form.prize3}
                      onChange={(e) => setForm({ ...form, prize3: e.target.value })}
                      placeholder="Ex.: Brinde JRCA"
                      className="w-full h-9 px-3 rounded-lg border border-slate-300 bg-white text-xs"
                    />
                  </div>
                )}
                <div>
                  <label className="block text-[11px] font-medium text-slate-600 mb-1">
                    Data da apuração / divulgação
                  </label>
                  <input
                    type="date"
                    value={form.drawDateIso}
                    onChange={(e) => setForm({ ...form, drawDateIso: e.target.value })}
                    className="w-full h-9 px-2.5 rounded-lg border border-slate-300 bg-white text-xs tabular-nums"
                  />
                </div>
              </div>

              {form.raffleMode === 'concurso_feed' && (
                <>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="block text-[11px] font-medium text-slate-600 mb-1">
                        Hashtag obrigatória no Feed
                      </label>
                      <input
                        type="text"
                        value={form.contestHashtag}
                        onChange={(e) => setForm({ ...form, contestHashtag: e.target.value })}
                        placeholder="#CarnavalJRCA2027"
                        className="w-full h-9 px-3 rounded-lg border border-slate-300 bg-white text-xs font-mono"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] font-medium text-slate-600 mb-1">
                        Fórmula de cálculo do ranking
                      </label>
                      <select
                        value={form.rankingCriteria}
                        onChange={(e) =>
                          setForm({
                            ...form,
                            rankingCriteria: e.target.value as ContestRankingCriteria,
                          })
                        }
                        className="w-full h-9 px-2.5 rounded-lg border border-slate-300 bg-white text-xs"
                      >
                        <option value="curtidas">Mais curtidas</option>
                        <option value="curtidas_comentarios">Curtidas + comentários</option>
                        <option value="engajamento_total">Engajamento total (curtida + coment. + comp.)</option>
                      </select>
                    </div>
                  </div>

                  <div className="p-2.5 rounded-lg bg-blue-50 border border-blue-200 text-[11px] text-blue-900">
                    <strong>Como o ranking é calculado:</strong>{' '}
                    {RANKING_CRITERIA_FORMULAS[form.rankingCriteria]}
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 pt-1">
                    <label className="flex items-center gap-2 text-xs text-slate-700 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={form.showRanking}
                        onChange={(e) => setForm({ ...form, showRanking: e.target.checked })}
                        className="rounded border-slate-300"
                      />
                      <span>Exibir ranking ao vivo</span>
                    </label>
                    <label className="flex items-center gap-2 text-xs text-slate-700 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={form.requirePhoto}
                        onChange={(e) => setForm({ ...form, requirePhoto: e.target.checked })}
                        className="rounded border-slate-300"
                      />
                      <span>Exigir foto anexada</span>
                    </label>
                    <select
                      value={form.maxEntriesPerUser}
                      onChange={(e) =>
                        setForm({ ...form, maxEntriesPerUser: Number(e.target.value) })
                      }
                      className="h-8 px-2 rounded-lg border border-slate-300 bg-white text-[11px]"
                    >
                      <option value={1}>1 foto por colaborador</option>
                      <option value={0}>Fotos ilimitadas</option>
                    </select>
                  </div>

                  {!editingId && (
                    <label className="flex items-center gap-2 text-xs text-slate-800 font-medium cursor-pointer">
                      <input
                        type="checkbox"
                        checked={form.autoCreateTopic}
                        onChange={(e) => setForm({ ...form, autoCreateTopic: e.target.checked })}
                        className="rounded border-slate-300"
                      />
                      <span>Criar automaticamente o tópico {normalizeHashtag(form.contestHashtag) || '#hashtag'} na Rede Social</span>
                    </label>
                  )}
                </>
              )}

              <div>
                <label className="block text-[11px] font-medium text-slate-600 mb-1">
                  Regulamento resumido (exibido aos colaboradores)
                </label>
                <textarea
                  rows={2}
                  value={form.rulesText}
                  onChange={(e) => setForm({ ...form, rulesText: e.target.value })}
                  placeholder="Explique quem pode participar, critérios de desempate e prazo."
                  className="w-full p-2.5 rounded-lg border border-slate-300 bg-white text-xs"
                />
              </div>
            </div>
          )}

          {/* Schedule & End Date Deadline */}
          <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-3">
            <div className="flex items-center justify-between gap-2">
              <p className="text-xs font-semibold text-slate-900">Período de participação</p>
              <label className="inline-flex items-center gap-2 text-xs text-slate-700 cursor-pointer">
                <input
                  type="checkbox"
                  checked={form.hasEndDate}
                  onChange={(e) => setForm({ ...form, hasEndDate: e.target.checked })}
                  className="rounded border-slate-300"
                />
                <span>Definir prazo final</span>
              </label>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-[11px] font-medium text-slate-600 mb-1">
                  Data de início
                </label>
                <input
                  type="date"
                  value={form.startDateIso}
                  onChange={(e) => setForm({ ...form, startDateIso: e.target.value })}
                  className="w-full h-9 px-2.5 rounded-lg border border-slate-300 bg-white text-xs tabular-nums"
                />
              </div>
              <div>
                <label className="block text-[11px] font-medium text-slate-600 mb-1">
                  Prazo final de encerramento
                </label>
                <input
                  type="date"
                  disabled={!form.hasEndDate}
                  value={form.endDateIso}
                  min={form.startDateIso}
                  onChange={(e) => setForm({ ...form, endDateIso: e.target.value })}
                  className="w-full h-9 px-2.5 rounded-lg border border-slate-300 bg-white text-xs tabular-nums disabled:bg-slate-100 disabled:text-slate-400"
                />
              </div>
            </div>

            {form.hasEndDate && (
              <div className="flex flex-wrap items-center gap-1.5 pt-0.5">
                <span className="text-[11px] text-slate-500 mr-1">Atalhos:</span>
                {[7, 15, 30, 60].map((days) => (
                  <button
                    key={days}
                    type="button"
                    onClick={() =>
                      setForm({ ...form, endDateIso: addDaysIso(form.startDateIso, days) })
                    }
                    className="px-2 py-1 rounded border border-slate-200 bg-white text-[11px] font-medium text-slate-700 hover:bg-slate-100"
                  >
                    +{days} dias
                  </button>
                ))}
              </div>
            )}
          </div>

          {(form.kind === 'enquete' || form.kind === 'votacao') && (
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Opções de resposta (uma por linha)
              </label>
              <textarea
                rows={3}
                value={form.optionsText}
                onChange={(e) => setForm({ ...form, optionsText: e.target.value })}
                className="w-full p-2.5 rounded-lg border border-slate-300 text-xs"
              />
            </div>
          )}
        </div>
      </Modal>

      {/* Close Confirmation Modal */}
      <Modal
        open={!!closeTarget}
        onClose={() => setCloseTarget(null)}
        title="Encerrar participação?"
        subtitle={closeTarget?.title}
        maxWidthClass="max-w-md"
        footer={
          closeTarget && (
            <>
              <button
                type="button"
                onClick={() => setCloseTarget(null)}
                className="px-4 py-2 rounded-lg border border-slate-300 bg-white text-xs font-medium text-slate-700"
              >
                Cancelar
              </button>
              <button
                type="button"
                onClick={() => {
                  if (closeTarget) openDraw(closeTarget);
                }}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg text-xs font-semibold text-white bg-amber-600 hover:bg-amber-700"
              >
                <XCircle className="h-3.5 w-3.5" />
                <span>
                  {closeTarget?.kind === 'sorteio'
                    ? 'Sortear vencedor e encerrar'
                    : 'Confirmar encerramento'}
                </span>
              </button>
            </>
          )
        }
      >
        <p className="text-sm text-slate-600 leading-relaxed">
          {closeTarget?.kind === 'sorteio'
            ? 'Ao encerrar, o vencedor será sorteado automaticamente (pelo ranking do concurso ou aleatório) e o resultado ficará visível para os colaboradores.'
            : 'Ao encerrar esta ação, novos votos e participações serão bloqueados imediatamente no portal e o resultado final ficará visível para os colaboradores. Você poderá reabri-la depois, se necessário.'}
        </p>
      </Modal>

      {/* Draw Ceremony Modal */}
      <Modal
        open={!!drawTarget}
        onClose={() => {
          if (drawPhase !== 'spinning') {
            setDrawTarget(null);
            setDrawnPlaces([]);
            setPendingPlace(null);
          }
        }}
        title={
          drawPhase === 'spinning'
            ? `Sorteando ${drawTotalPlaces - drawnPlaces.length}º lugar...`
            : drawPhase === 'done'
            ? 'Pódio completo!'
            : `🎉 ${pendingPlace?.place}º lugar`
        }
        subtitle={drawTarget?.camp.title}
        maxWidthClass="max-w-md"
        footer={
          drawTarget && drawPhase === 'reveal' && pendingPlace ? (
            <>
              <button
                type="button"
                onClick={() => {
                  setDrawTarget(null);
                  setDrawnPlaces([]);
                  setPendingPlace(null);
                }}
                className="px-4 py-2 rounded-lg border border-slate-300 bg-white text-xs font-medium text-slate-700"
              >
                Cancelar sorteio
              </button>
              {!drawTarget.camp.contestHashtag && (
                <button
                  type="button"
                  onClick={rerollDrawnPlace}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg text-xs font-semibold text-white bg-slate-700 hover:bg-slate-800"
                >
                  <RotateCcw className="h-3.5 w-3.5" />
                  <span>Sortear novamente</span>
                </button>
              )}
              <button
                type="button"
                onClick={confirmDrawnPlace}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg text-xs font-semibold text-white bg-emerald-600 hover:bg-emerald-700"
              >
                <CheckCircle2 className="h-3.5 w-3.5" />
                <span>
                  {drawnPlaces.length + 1 >= drawTotalPlaces
                    ? 'Ver pódio final'
                    : `Confirmar ${pendingPlace.place}º e sortear próximo`}
                </span>
              </button>
            </>
          ) : drawTarget && drawPhase === 'done' ? (
            <>
              <button
                type="button"
                onClick={() => {
                  setDrawTarget(null);
                  setDrawnPlaces([]);
                  setPendingPlace(null);
                }}
                className="px-4 py-2 rounded-lg border border-slate-300 bg-white text-xs font-medium text-slate-700"
              >
                Voltar
              </button>
              <button
                type="button"
                onClick={announceDrawnPodium}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg text-xs font-semibold text-white bg-emerald-600 hover:bg-emerald-700"
              >
                <Trophy className="h-3.5 w-3.5" />
                <span>Anunciar vencedores</span>
              </button>
            </>
          ) : null
        }
      >
        {drawTarget && drawPhase === 'reveal' && <ConfettiOverlay />}
        {drawTarget && (
          <div className="relative">
            {drawPhase === 'spinning' ? (
              <div className="py-8 text-center space-y-3">
                <div className="relative mx-auto h-24 w-24">
                  <div className="absolute inset-0 rounded-full border-4 border-slate-200 border-t-amber-500 animate-spin" />
                  <Trophy className="absolute inset-0 m-auto h-10 w-10 text-amber-500" />
                </div>
                <p className="text-[11px] font-semibold uppercase tracking-widest text-slate-400">
                  {drawTarget.camp.contestHashtag ? 'Apurando ranking' : 'Girando a roleta'}
                </p>
                <p
                  key={drawDisplay}
                  className="font-display text-3xl font-bold text-slate-900 tabular-nums animate-fade-up"
                >
                  {drawDisplay || '...'}
                </p>
                <p className="text-xs text-slate-500">
                  {drawTarget.camp.contestHashtag
                    ? `Critério: ${RANKING_CRITERIA_LABELS[drawTarget.camp.rankingCriteria || 'curtidas']}`
                    : `${rafflePool.length} números da sorte na disputa`}
                </p>
              </div>
            ) : drawPhase === 'reveal' && pendingPlace ? (
              <div className="py-4 text-center space-y-4">
                <div className="mx-auto h-16 w-16 rounded-full bg-amber-100 border border-amber-300 flex items-center justify-center">
                  <span className="text-2xl">
                    {pendingPlace.place === 1 ? '🥇' : pendingPlace.place === 2 ? '🥈' : '🥉'}
                  </span>
                </div>
                <div>
                  <p className="text-[11px] font-semibold uppercase tracking-widest text-emerald-700">
                    {pendingPlace.place}º lugar
                  </p>
                  {pendingPlace.ticket && (
                    <p className="font-mono text-sm font-bold text-slate-500 mt-0.5">
                      Número da sorte: {pendingPlace.ticket}
                    </p>
                  )}
                  <p className="font-display text-2xl font-bold text-slate-900 mt-1">
                    {getEmployeeById(pendingPlace.employeeId)?.name || 'Colaborador'}
                  </p>
                  {(() => {
                    const emp = getEmployeeById(pendingPlace.employeeId);
                    return emp ? (
                      <p className="text-xs text-slate-500 mt-0.5">
                        {emp.unit} · {emp.role}
                      </p>
                    ) : null;
                  })()}
                </div>
                {pendingPlace.prize && (
                  <div className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-slate-900 text-amber-300 text-sm font-semibold">
                    Prêmio: {pendingPlace.prize}
                  </div>
                )}
              </div>
            ) : drawPhase === 'done' ? (
              <div className="py-4 text-center space-y-4">
                <div className="mx-auto h-16 w-16 rounded-full bg-amber-100 border border-amber-300 flex items-center justify-center">
                  <Trophy className="h-8 w-8 text-amber-600" />
                </div>
                <p className="text-[11px] font-semibold uppercase tracking-widest text-emerald-700">
                  Pódio do sorteio
                </p>
                <div className="space-y-2">
                  {[...drawnPlaces]
                    .sort((a, b) => a.place - b.place)
                    .map((entry) => {
                      const emp = getEmployeeById(entry.employeeId);
                      const medals = ['🥇', '🥈', '🥉'];
                      return (
                        <div
                          key={entry.place}
                          className={`flex items-center justify-between gap-3 px-4 py-2.5 rounded-xl border text-left ${
                            entry.place === 1
                              ? 'bg-amber-50 border-amber-300'
                              : 'bg-slate-50 border-slate-200'
                          }`}
                        >
                          <div className="flex items-center gap-2.5 min-w-0">
                            <span className="text-lg leading-none">{medals[entry.place - 1]}</span>
                            <div className="min-w-0">
                              <p className="text-sm font-bold text-slate-900 truncate">
                                {emp?.name || 'Colaborador'}
                              </p>
                              {emp && (
                                <p className="text-[11px] text-slate-500 truncate">
                                  {emp.unit}
                                  {entry.ticket ? ` · ${entry.ticket}` : ''}
                                </p>
                              )}
                            </div>
                          </div>
                          {entry.prize && (
                            <span className="text-[11px] font-semibold text-slate-700 whitespace-nowrap">
                              {entry.prize}
                            </span>
                          )}
                        </div>
                      );
                    })}
                </div>
                <p className="text-[11px] text-slate-400 leading-relaxed">
                  Ao anunciar, o resultado fica visível para todos os colaboradores e os
                  vencedores recebem notificação no portal.
                </p>
              </div>
            ) : null}
          </div>
        )}
      </Modal>

      {/* Results & Contest Ranking Apuração Modal */}
      <Modal
        open={!!reportTarget}
        onClose={() => setReportTargetId(null)}
        title={
          reportTarget?.contestHashtag
            ? 'Apuração e ranking do concurso'
            : 'Resultados e participação'
        }
        subtitle={reportTarget?.title}
        maxWidthClass={reportTarget?.contestHashtag ? 'max-w-2xl' : 'max-w-lg'}
        footer={
          reportTarget && (
            <>
              <button
                type="button"
                onClick={() => setReportTargetId(null)}
                className="px-4 py-2 rounded-lg border border-slate-300 bg-white text-xs font-medium text-slate-700"
              >
                Fechar
              </button>
              {reportTarget.status === 'ativa' ? (
                <button
                  type="button"
                  onClick={() => {
                    setReportTargetId(null);
                    setCloseTarget(reportTarget);
                  }}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg text-xs font-semibold text-white bg-amber-600 hover:bg-amber-700"
                >
                  <XCircle className="h-3.5 w-3.5" />
                  <span>Encerrar agora</span>
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => updateCampaignStatus(reportTarget.id, 'ativa')}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg text-xs font-semibold text-white bg-blue-700 hover:bg-blue-800"
                >
                  <RotateCcw className="h-3.5 w-3.5" />
                  <span>Reabrir ação</span>
                </button>
              )}
            </>
          )
        }
      >
        {reportTarget && (
          <div className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-600 pb-3 border-b border-slate-200">
              <span>
                Participações:{' '}
                <strong className="text-slate-950 tabular-nums">
                  {reportTarget.contestHashtag
                    ? contestReportEntries.length
                    : reportTarget.participantsCount}
                </strong>
              </span>
              <span>
                Prazo: <strong className="text-slate-900 tabular-nums">{reportTarget.endDate}</strong>
              </span>
              {reportTarget.drawDate && (
                <span>
                  Apuração:{' '}
                  <strong className="text-slate-900 tabular-nums">{reportTarget.drawDate}</strong>
                </span>
              )}
              <span
                className={`px-2 py-0.5 rounded border font-semibold ${
                  STATUS_META[reportTarget.status].className
                }`}
              >
                {STATUS_META[reportTarget.status].label}
              </span>
            </div>

            {reportTarget.contestHashtag ? (
              <div className="space-y-4">
                <div className="p-3 rounded-xl bg-blue-50 border border-blue-200 text-xs text-blue-950 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                  <div>
                    <p className="font-bold">
                      Critério: {RANKING_CRITERIA_LABELS[reportTarget.rankingCriteria || 'curtidas']}
                    </p>
                    <p className="text-[11px] text-blue-800">
                      {RANKING_CRITERIA_FORMULAS[reportTarget.rankingCriteria || 'curtidas']}
                    </p>
                  </div>
                  <span className="font-mono text-[11px] font-bold text-red-700 shrink-0">
                    {reportTarget.contestHashtag}
                  </span>
                </div>

                {reportTarget.podium && reportTarget.podium.length > 0 ? (
                  <div className="p-3.5 rounded-xl bg-emerald-50 border border-emerald-300 space-y-2">
                    <div className="flex items-center justify-between gap-3">
                      <p className="text-xs font-bold text-emerald-950 inline-flex items-center gap-1.5">
                        <Trophy className="h-4 w-4 text-emerald-700" />
                        Pódio oficial proclamado
                      </p>
                      <button
                        type="button"
                        onClick={() => handleClearWinner(reportTarget)}
                        className="text-[11px] font-semibold text-emerald-800 underline hover:text-red-700 shrink-0"
                      >
                        Remover
                      </button>
                    </div>
                    {reportTarget.podium.map((entry) => {
                      const emp = getEmployeeById(entry.employeeId);
                      return (
                        <p key={entry.place} className="text-[11px] text-emerald-900 pl-5">
                          {entry.place}º lugar:{' '}
                          <strong>{emp?.name || 'Colaborador'}</strong>
                          {entry.prize ? ` — ${entry.prize}` : ''}
                        </p>
                      );
                    })}
                  </div>
                ) : reportTarget.winnerEmployeeId && (() => {
                  const winner = getEmployeeById(reportTarget.winnerEmployeeId);
                  return (
                    <div className="p-3.5 rounded-xl bg-emerald-50 border border-emerald-300 flex items-center justify-between gap-3">
                      <div className="flex items-center gap-2.5">
                        <Trophy className="h-5 w-5 text-emerald-700 shrink-0" />
                        <div>
                          <p className="text-xs font-bold text-emerald-950">
                            Vencedor oficial proclamado: {winner?.name || 'Colaborador'}
                          </p>
                          <p className="text-[11px] text-emerald-800">
                            {winner?.unit} · Prêmio: {reportTarget.prize}
                          </p>
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => handleClearWinner(reportTarget)}
                        className="text-[11px] font-semibold text-emerald-800 underline hover:text-red-700 shrink-0"
                      >
                        Remover
                      </button>
                    </div>
                  );
                })()}

                <label className="flex items-center gap-2 text-xs text-slate-700 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={closeOnProclaim}
                    onChange={(e) => setCloseOnProclaim(e.target.checked)}
                    className="rounded border-slate-300"
                  />
                  <span>Encerrar concurso automaticamente ao definir o vencedor</span>
                </label>

                {(reportTarget.winnerCount || 1) > 1 && !reportTarget.podium?.length && (
                  <button
                    type="button"
                    onClick={() => handleProclaimPodium(reportTarget)}
                    className="w-full inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg text-xs font-semibold text-white bg-slate-950 hover:bg-emerald-700 transition-colors"
                  >
                    <Trophy className="h-3.5 w-3.5" />
                    <span>Proclamar pódio pelo ranking (top {reportTarget.winnerCount})</span>
                  </button>
                )}

                {contestReportEntries.length === 0 ? (
                  <div className="p-6 rounded-xl bg-slate-50 border border-slate-200 text-center text-xs text-slate-600">
                    Nenhuma publicação com <strong>{reportTarget.contestHashtag}</strong>
                    {reportTarget.requirePhoto !== false ? ' e foto anexada' : ''} até o momento.
                  </div>
                ) : (
                  <div className="space-y-2.5 max-h-80 overflow-y-auto pr-1">
                    {contestReportEntries.map((entry, idx) => {
                      const author = getEmployeeById(entry.post.authorId);
                      const isWinner = reportTarget.winnerPostId === entry.post.id;
                      return (
                        <div
                          key={entry.post.id}
                          className={`p-3 rounded-xl border flex flex-col sm:flex-row sm:items-center gap-3 ${
                            isWinner
                              ? 'border-emerald-400 bg-emerald-50/70'
                              : idx === 0
                              ? 'border-slate-300 bg-slate-100/70'
                              : 'border-slate-200 bg-white'
                          }`}
                        >
                          <span
                            className={`h-7 w-7 rounded-full text-xs font-bold text-white flex items-center justify-center shrink-0 tabular-nums ${
                              idx === 0
                                ? 'bg-slate-900'
                                : idx === 1
                                ? 'bg-slate-600'
                                : 'bg-slate-500'
                            }`}
                          >
                            {idx + 1}º
                          </span>
                          {entry.post.coverImage && (
                            <div className="h-12 w-16 rounded-lg overflow-hidden bg-slate-100 shrink-0">
                              <SafeImage
                                src={entry.post.coverImage}
                                alt={author?.name || 'Foto'}
                              />
                            </div>
                          )}
                          <div className="min-w-0 flex-1">
                            <p className="text-xs font-bold text-slate-950 truncate">
                              {author?.name}
                            </p>
                            <p className="text-[11px] text-slate-500 truncate">
                              {author?.unit}
                            </p>
                            <div className="flex items-center gap-3 mt-1 text-[11px] text-slate-600 tabular-nums">
                              <span className="inline-flex items-center gap-1">
                                <Heart className="h-3 w-3 text-red-500" />
                                {entry.likes}
                              </span>
                              <span className="inline-flex items-center gap-1">
                                <MessageCircle className="h-3 w-3 text-blue-600" />
                                {entry.comments}
                              </span>
                              <span className="inline-flex items-center gap-1">
                                <Share2 className="h-3 w-3 text-slate-500" />
                                {entry.shares}
                              </span>
                            </div>
                          </div>
                          <div className="flex sm:flex-col items-center sm:items-end justify-between gap-1.5 shrink-0">
                            <span className="text-sm font-bold text-slate-950 tabular-nums">
                              {entry.score} pts
                            </span>
                            {isWinner ? (
                              <span className="inline-flex items-center gap-1 text-[11px] font-bold text-emerald-700">
                                <Trophy className="h-3.5 w-3.5" />
                                Vencedor
                              </span>
                            ) : (
                              <button
                                type="button"
                                onClick={() =>
                                  handleProclaimWinner(
                                    reportTarget,
                                    entry.post.id,
                                    entry.post.authorId
                                  )
                                }
                                className="px-2.5 py-1 rounded-lg bg-slate-950 hover:bg-emerald-700 text-white text-[11px] font-semibold transition-colors whitespace-nowrap"
                              >
                                Definir vencedor
                              </button>
                            )}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            ) : reportTarget.kind === 'sorteio' && !reportTarget.contestHashtag ? (
              <div className="space-y-4">
                <div className="grid grid-cols-3 gap-2 text-center">
                  <div className="p-3 rounded-xl bg-slate-50 border border-slate-200">
                    <p className="text-lg font-bold text-slate-900 tabular-nums">
                      {reportTarget.participants?.length || reportTarget.participantsCount}
                    </p>
                    <p className="text-[10px] text-slate-500 font-medium">Números da sorte</p>
                  </div>
                  <div className="p-3 rounded-xl bg-slate-50 border border-slate-200">
                    <p className="text-lg font-bold text-slate-900 tabular-nums">
                      {reportTarget.winnerCount || 1}º–{reportTarget.winnerCount || 1}º
                    </p>
                    <p className="text-[10px] text-slate-500 font-medium">Lugares premiados</p>
                  </div>
                  <div className="p-3 rounded-xl bg-slate-50 border border-slate-200">
                    <p className="text-lg font-bold text-slate-900 tabular-nums">
                      {reportTarget.podium?.length || reportTarget.winnerEmployeeId ? 'Sim' : '—'}
                    </p>
                    <p className="text-[10px] text-slate-500 font-medium">Resultado</p>
                  </div>
                </div>

                {reportTarget.podium && reportTarget.podium.length > 0 ? (
                  <div className="space-y-2">
                    <p className="text-xs font-bold text-slate-800">Resultado oficial</p>
                    {[...reportTarget.podium]
                      .sort((a, b) => a.place - b.place)
                      .map((entry) => {
                        const emp = getEmployeeById(entry.employeeId);
                        const medals = ['🥇', '🥈', '🥉'];
                        return (
                          <div
                            key={entry.place}
                            className={`p-3 rounded-xl border flex items-center gap-3 ${
                              entry.place === 1
                                ? 'border-amber-300 bg-amber-50'
                                : 'border-slate-200 bg-white'
                            }`}
                          >
                            <span className="text-xl leading-none">{medals[entry.place - 1]}</span>
                            {entry.postId &&
                              publications.find((p) => p.id === entry.postId)?.coverImage && (
                                <div className="h-11 w-14 rounded-lg overflow-hidden bg-slate-100 shrink-0">
                                  <SafeImage
                                    src={publications.find((p) => p.id === entry.postId)!.coverImage!}
                                    alt={emp?.name || 'Prêmio'}
                                  />
                                </div>
                              )}
                            <div className="min-w-0 flex-1">
                              <p className="text-xs font-bold text-slate-950 truncate">
                                {emp?.name || 'Colaborador'}
                              </p>
                              <p className="text-[11px] text-slate-500 truncate">
                                {emp?.unit}
                                {entry.ticket ? ` · Número ${entry.ticket}` : ''}
                              </p>
                            </div>
                            {entry.prize && (
                              <span className="text-[11px] font-semibold text-slate-700 whitespace-nowrap">
                                {entry.prize}
                              </span>
                            )}
                          </div>
                        );
                      })}
                  </div>
                ) : (
                  <div className="p-5 rounded-xl bg-slate-50 border border-slate-200 text-center space-y-1.5">
                    <Ticket className="h-5 w-5 text-slate-400 mx-auto" />
                    <p className="text-xs font-semibold text-slate-700">
                      Sorteio ainda não realizado
                    </p>
                    <p className="text-[11px] text-slate-500">
                      {reportTarget.status === 'ativa'
                        ? 'Encerre a ação para girar a roleta com os números da sorte.'
                        : 'Nenhum vencedor foi registrado para esta ação.'}
                    </p>
                  </div>
                )}

                <div className="p-3 rounded-xl bg-slate-50 border border-slate-200 text-[11px] text-slate-600 space-y-1">
                  <p>
                    <strong>Prêmios:</strong>{' '}
                    {[
                      reportTarget.prize && `1º ${reportTarget.prize}`,
                      reportTarget.prize2 && `2º ${reportTarget.prize2}`,
                      reportTarget.prize3 && `3º ${reportTarget.prize3}`,
                    ]
                      .filter(Boolean)
                      .join(' · ') || 'Não informado'}
                  </p>
                </div>
              </div>
            ) : reportTarget.options ? (
              <div className="space-y-3">
                {reportTarget.options.map((opt) => {
                  const total = reportTarget.options!.reduce((a, b) => a + b.votes, 0);
                  const pct = total > 0 ? Math.round((opt.votes / total) * 100) : 0;
                  return (
                    <div key={opt.id} className="space-y-1">
                      <div className="flex items-center justify-between text-xs">
                        <span className="font-medium text-slate-800">{opt.label}</span>
                        <span className="font-mono tabular-nums text-slate-600">
                          {opt.votes} ({pct}%)
                        </span>
                      </div>
                      <div className="h-2.5 rounded-full bg-slate-100 overflow-hidden">
                        <div
                          className="h-full rounded-full transition-all duration-500"
                          style={{ width: `${pct}%`, backgroundColor: portalConfig.accentColor }}
                        />
                      </div>
                    </div>
                  );
                })}
              </div>
            ) : (
              <p className="text-sm text-slate-600">
                Ação sem opções de múltipla escolha. Os registros de participação podem ser consultados no módulo de Relatórios.
              </p>
            )}
          </div>
        )}
      </Modal>
    </div>
  );
};
