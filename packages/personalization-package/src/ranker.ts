import type { Article, ContentItem, UserState, UserPreferences } from "./types";
import { cosineSimilarity } from "./math";

// Recency weight:
// - 1.0 for <= 5 days old
// - linear decay to 0.8 for 5–10 days
// - 0.0 for > 10 days (skip)
export function recencyWeight(publishedAt: Date | string | undefined): number {
  if (!publishedAt) return 0;
  const t = new Date(publishedAt).getTime();
  if (!t) return 0;
  const ageDays = (Date.now() - t) / 86400000;
  if (ageDays <= 5) return 1.0;
  if (ageDays >= 10) return 0.0;
  const frac = (ageDays - 5) / 5; // 0..1
  return 1.0 - 0.2 * frac; // 1.0 → 0.8
}

function computeBoost(a: Article, prefs?: UserPreferences): number {
  if (!prefs) return 0;
  let boost = 0;
  const d = a.domain?.toLowerCase() || '';
  const auth = (a.author || '').toLowerCase();
  if (d && prefs.favoriteDomains && prefs.favoriteDomains[d] != null) boost += prefs.favoriteDomains[d];
  if (auth && prefs.favoriteAuthors && prefs.favoriteAuthors[auth] != null) boost += prefs.favoriteAuthors[auth];
  return Math.min(boost, 0.1);
}

export function rankFromArticles(
  articles: Article[],
  user: UserState,
  preferences?: UserPreferences
): Array<ContentItem & { score: number; reasons: string[] }> {
  const out: Array<ContentItem & { score: number; reasons: string[] }> = [];

  for (const a of articles) {
    if (user.blockedIds?.includes(a.id)) continue;
    const rec = recencyWeight(a.publishedAt);
    if (rec <= 0) continue; // older than 10 days

    const sim = cosineSimilarity(user.vector, a.embedding);
    const boost = computeBoost(a, preferences);
    const score = sim * 0.8 + rec * 0.1 + boost * 0.1;

    const summary = a.title; // Keep compact; callers can generate LLM summary separately
    const item: ContentItem & { score: number; reasons: string[] } = {
      id: a.id,
      type: a.type || 'news',
      title: a.title,
      summary,
      tags: a.topics || [],
      date: typeof a.publishedAt === 'string' ? a.publishedAt : a.publishedAt.toISOString(),
      vector: a.embedding,
      url: a.url,
      publisher: a.domain,
      score,
      reasons: [],
    };
    out.push(item);
  }

  out.sort((a, b) => b.score - a.score);
  return out;
}


