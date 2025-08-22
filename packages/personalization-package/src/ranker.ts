import type { Article, ContentItem, UserState } from "./types";
import { cosineSimilarity } from "./math";

const PROMO_WORDS = ["deal", "coupon", "discount", "sale", "promo", "offer", "save"];
const TRAVEL_WORDS = ["travel", "flight", "hotel", "airline", "tourism", "visa", "rail", "train", "trip"];

function hasWord(hay: string, words: string[]) {
  return words.some((w) => hay.includes(w));
}

function deriveTypeAndRegion(hay: string, userCity?: string): { type: ContentItem["type"]; region?: string } {
  const lcCity = (userCity || "").toLowerCase();
  if (lcCity && hay.includes(lcCity)) return { type: "local", region: userCity };
  if (hasWord(hay, TRAVEL_WORDS)) return { type: "travel" };
  if (hasWord(hay, PROMO_WORDS)) return { type: "promo" };
  return { type: "news" };
}

function deriveTags(hay: string): string[] {
  const tags: string[] = [];
  if (hasWord(hay, ["economy", "markets", "market", "stocks", "finance"])) tags.push("finance", "markets");
  if (hasWord(hay, ["ai", "artificial intelligence", "machine learning"])) tags.push("ai", "tech");
  if (hasWord(hay, ["football", "soccer", "basketball", "nba", "nfl", "f1", "tennis"])) tags.push("sports");
  if (hasWord(hay, ["travel", "flight", "hotel"])) tags.push("travel");
  if (hasWord(hay, ["deal", "discount", "sale"])) tags.push("deals");
  return Array.from(new Set(tags));
}

function recencyBonus(publishedAt?: string) {
  if (!publishedAt) return 0;
  const t = new Date(publishedAt).getTime();
  if (!t) return 0;
  const ageH = (Date.now() - t) / 36e5; // hours
  if (ageH >= 72) return 0;
  return Math.max(0, (72 - ageH) / 72) * 0.06; // up to +0.06 within last 72h
}

export function scoreItemFromArticle(article: Article, user: UserState) {
  const hay = `${article.title} ${article.text.slice(0, 600)}`.toLowerCase();
  const base = cosineSimilarity(user.vector, article.embedding);
  const { type, region } = deriveTypeAndRegion(hay, user.context.city);
  const tags = deriveTags(hay);
  const summary = article.text.replace(/\s+/g, " ").slice(0, 220);

  let score = base;
  const reasons: string[] = [];

  if (type === "promo") score -= 0.05;

  const interestList = (user.context.interests || "").split(",").map((s) => s.trim().toLowerCase()).filter(Boolean);
  const hobbyList = (user.context.hobby || "").split(",").map((s) => s.trim().toLowerCase()).filter(Boolean);

  for (const k of interestList) if (k && hay.includes(k)) { score += 0.03; reasons.push(`Matches your interest: ${k}`); }
  for (const k of hobbyList) if (k && hay.includes(k)) { score += 0.03; reasons.push(`Matches your hobby: ${k}`); }

  if (region) { score += 0.12; reasons.push(`Local to ${region}`); }

  const rb = recencyBonus(article.publishedAt);
  if (rb > 0) { score += rb; reasons.push("Recent"); }

  if (user.blockedIds?.includes(article.id)) { score -= 0.25; reasons.push("Hidden by your feedback"); }

  const item: ContentItem & { score: number; reasons: string[] } = {
    id: article.id,
    type, region,
    title: article.title,
    summary,
    tags,
    date: article.publishedAt,
    vector: article.embedding,
    url: article.url,
    publisher: article.publisher,
    score, reasons,
  };
  return item;
}

export function rankFromArticles(
  articles: Article[],
  user: UserState
): Array<ContentItem & { score: number; reasons: string[] }> {
  const scored = articles.map((a) => scoreItemFromArticle(a, user));
  scored.sort((a, b) => b.score - a.score);

  const seen = new Map<string, number>();
  for (const it of scored) {
    const topTag = it.tags[0]?.toLowerCase();
    if (!topTag) continue;
    const count = (seen.get(topTag) || 0) + 1;
    seen.set(topTag, count);
    if (count > 2) {
      it.score -= 0.05 * (count - 2);
      it.reasons.push("Diversity balance");
    }
  }

  scored.sort((a, b) => b.score - a.score);
  return scored;
}


