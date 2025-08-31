// apps/web/src/app/api/admin/preview-digest/route.ts
import { db } from '@/lib/db';
import { users, articles } from '@/lib/db/schema';
import { eq, gte } from 'drizzle-orm';
import { subDays } from 'date-fns';
import { rankFromArticles, type Article as PersonalizationArticle, type UserState, type ContentItem, type UserPreferences } from 'paperboy-personalization';

export const runtime = 'nodejs';

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const userId = searchParams.get('userId');
  if (!userId) return new Response('userId is required', { status: 400 });

  const userRows = await db.select().from(users).where(eq(users.id, userId)).limit(1);
  const user = userRows[0];
  if (!user) return new Response('User not found', { status: 404 });

  const tenDaysAgo = subDays(new Date(), 10);
  const recent = await db.select().from(articles).where(gte(articles.publishedAt, tenDaysAgo));

  const toDomain = (u: string): string | undefined => { try { return new URL(u).host.replace(/^www\./, ''); } catch { return undefined; } };
  const items: PersonalizationArticle[] = recent.map((row) => ({
    id: row.id,
    title: row.title,
    url: row.url,
    publishedAt: row.publishedAt ?? new Date(),
    domain: toDomain(row.url),
    embedding: (row.embedding as unknown as number[]) || [],
  } as PersonalizationArticle));

  const vec = user.profileVector ?? new Array(1536).fill(0);
  const ranked = rankFromArticles(items, {
    base_vector: vec,
    vector: vec,
    context: {},
    v_plus: [],
    v_minus: [],
  } as unknown as UserState, undefined as unknown as UserPreferences).slice(0, 5);

  const payload = {
    userId,
    generatedAt: new Date().toISOString(),
    items: ranked.map((r: ContentItem & { score: number; reasons: string[] }) => ({
      id: r.id,
      title: r.title,
      url: r.url, // IMPORTANT: provide raw URL here (no redirect) to avoid polluting CTR in preview
    })),
  };

  return new Response(JSON.stringify(payload, null, 2), { headers: { 'Content-Type': 'application/json' } });
}
