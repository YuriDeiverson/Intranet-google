import { CampaignItem, ContestRankingCriteria, Publication } from '../types/intranet';

export const RANKING_CRITERIA_LABELS: Record<ContestRankingCriteria, string> = {
  curtidas: 'Mais curtidas',
  curtidas_comentarios: 'Curtidas + comentários',
  engajamento_total: 'Engajamento total',
};

export const RANKING_CRITERIA_FORMULAS: Record<ContestRankingCriteria, string> = {
  curtidas: '1 ponto por curtida na foto concorrente',
  curtidas_comentarios: '1 ponto por curtida + 1 ponto por comentário',
  engajamento_total: '1 pt por curtida + 2 pts por comentário + 3 pts por compartilhamento',
};

export function normalizeHashtag(raw: string): string {
  const cleaned = raw.trim().replace(/\s+/g, '');
  if (!cleaned) return '';
  return cleaned.startsWith('#') ? cleaned : `#${cleaned}`;
}

export function computeContestScore(
  post: Publication,
  criteria: ContestRankingCriteria = 'curtidas'
): number {
  const likes = post.likes || 0;
  const comments = post.comments?.length || 0;
  const shares = post.shares || 0;

  if (criteria === 'curtidas_comentarios') {
    return likes + comments;
  }
  if (criteria === 'engajamento_total') {
    return likes + comments * 2 + shares * 3;
  }
  return likes;
}

export interface ContestRankingEntry {
  post: Publication;
  score: number;
  likes: number;
  comments: number;
  shares: number;
}

export function getContestEntries(
  campaign: CampaignItem | undefined | null,
  publications: Publication[]
): ContestRankingEntry[] {
  if (!campaign?.contestHashtag) return [];
  const tagLower = campaign.contestHashtag.toLowerCase();
  const criteria = campaign.rankingCriteria || 'curtidas';
  const requirePhoto = campaign.requirePhoto !== false;

  const matching = publications
    .filter((p) => {
      if (p.kind !== 'social' || p.status !== 'publicado') return false;
      const matchesTag =
        p.content.toLowerCase().includes(tagLower) ||
        p.tags.some((t) => t.toLowerCase() === tagLower);
      if (!matchesTag) return false;
      if (requirePhoto && !p.coverImage) return false;
      return true;
    })
    .map((post) => ({
      post,
      score: computeContestScore(post, criteria),
      likes: post.likes,
      comments: post.comments.length,
      shares: post.shares,
    }))
    .sort((a, b) => {
      if (b.score !== a.score) return b.score - a.score;
      if (b.likes !== a.likes) return b.likes - a.likes;
      return a.post.publishedAt.localeCompare(b.post.publishedAt);
    });

  if (campaign.maxEntriesPerUser === 1) {
    const seen = new Set<string>();
    return matching.filter((entry) => {
      if (seen.has(entry.post.authorId)) return false;
      seen.add(entry.post.authorId);
      return true;
    });
  }

  return matching;
}
