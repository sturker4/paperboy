import { inngest } from './client';
import { ingestOnce, type Article as IngestArticle } from 'news-ingestion-package';
import { rankFromArticles, type Article as PersonalizationArticle, type UserState, type UserPreferences } from 'paperboy-personalization';
import { db } from '@/lib/db';
import { articles, users, clickLinks, digestMessages } from '@/lib/db/schema';
import { sendWhatsAppMessage } from '@/lib/twilio';
import { summarizeArticlesForDigest } from '@/lib/openai';
import { sql, gte, eq, and, desc, inArray } from 'drizzle-orm';
import { createId } from '@paralleldrive/cuid2';
import { createRedirectLink } from '@/lib/ctr';
import { subDays, isSameDay } from 'date-fns';

// Embedding dimension constant for pgvector(1536)
const EMBEDDING_DIMS = 1536;

function coerceVector(input: unknown): number[] {
  if (Array.isArray(input)) return input as number[];
  if (typeof input === 'string' && input.startsWith('[')) {
    try { return JSON.parse(input) as number[]; } catch { return []; }
  }
  return [];
}

// Guard to ensure we only write valid vectors; otherwise write NULL
function isValidEmbedding(v: unknown): v is number[] {
  return Array.isArray(v) && v.length === EMBEDDING_DIMS;
}

// JOB 1: Fetch news every hour
export const ingestContent = inngest.createFunction(
  { id: 'ingest-content' },
  { cron: '0 * * * *' },
  async ({ step }) => {
    const processedArticles = await step.run("run-ingestion-pipeline", async (): Promise<IngestArticle[]> => {
      // Ask the ingestion package to return articles instead of writing to disk
      return await ingestOnce({ maxItems: 50, saveToFile: false });
    });

    if (processedArticles.length > 0) {
      await step.run("save-articles-to-db", async () => {
        const valuesToInsert = processedArticles.map((article) => ({
          id: createId(),
          url: article.url,
          publisher: article.publisher,
          title: article.title,
          textContent: article.text,
          publishedAt: article.publishedAt ? new Date(article.publishedAt) : null,
          // Only write valid 1536-d vectors; otherwise NULL to satisfy pgvector(1536)
          embedding: isValidEmbedding(article.embedding) ? article.embedding : null,
        }));
        // Upsert by URL so existing rows gain fresh embedding/text
        await db
          .insert(articles)
          .values(valuesToInsert)
          .onConflictDoUpdate({
            target: articles.url,
            set: {
              publisher: sql`excluded.publisher`,
              title: sql`excluded.title`,
              textContent: sql`excluded.text_content`,
              publishedAt: sql`excluded.published_at`,
              embedding: sql`excluded.embedding`,
            },
          });
      });
    }
    return { message: `Ingested ${processedArticles.length} articles.` };
  }
);

function inWindowNow(userTz: string, sendHourLocal: number, windowMinutes = 10) {
  try {
    const now = new Date();
    const parts = new Intl.DateTimeFormat('en-US', {
      timeZone: userTz,
      hour12: false,
      hour: '2-digit',
      minute: '2-digit',
    }).formatToParts(now);

    const hh = Number(parts.find(p => p.type === 'hour')?.value ?? '0');
    const mm = Number(parts.find(p => p.type === 'minute')?.value ?? '0');
    const mins = hh * 60 + mm;
    return Math.abs(mins - sendHourLocal) <= windowMinutes;
  } catch {
    return false;
  }
}

// JOB 2: Send digests per user, gated by timezone window
export const generateUserDigests = inngest.createFunction(
  { id: 'generate-user-digests' },
  { cron: '*/10 * * * *' }, // check every 10 minutes; window gating prevents duplicates
  async ({ step }) => {
    const allUsers = await step.run("fetch-all-users", () => db.select().from(users));

    for (const user of allUsers) {
      await step.run(`process-digest-for-${user.id}`, async () => {
        console.log(`[digest] evaluating user=${user.id}`);
        // 1) Time window gating and daily once-only constraint
        if (!user.timezone || user.sendHourLocal == null) {
          const out = { status: 'skipped', reason: 'missing_timezone_or_send_hour', userId: user.id } as const;
          console.log(`[digest] ${out.reason} user=${user.id}`);
          return out;
        }
        if (user.lastDigestAt && isSameDay(new Date(user.lastDigestAt), new Date())) {
          const lda = user.lastDigestAt ? new Date(user.lastDigestAt as unknown as string).toISOString() : 'null';
          const out = { status: 'skipped', reason: 'already_sent_today', userId: user.id, lastDigestAt: lda } as const;
          console.log(`[digest] ${out.reason} user=${user.id} lastDigestAt=${lda}`);
          return out;
        }
        if (!inWindowNow(user.timezone, user.sendHourLocal, 10)) {
          // Compute current minutes in user's timezone for visibility
          const parts = new Intl.DateTimeFormat('en-US', { timeZone: user.timezone, hour12: false, hour: '2-digit', minute: '2-digit' }).formatToParts(new Date());
          const hh = Number(parts.find(p => p.type === 'hour')?.value ?? '0');
          const mm = Number(parts.find(p => p.type === 'minute')?.value ?? '0');
          const nowLocalMins = hh * 60 + mm;
          const out = { status: 'skipped', reason: 'outside_window', userId: user.id, timezone: user.timezone, sendHourLocal: user.sendHourLocal, nowLocalMins } as const;
          console.log(`[digest] ${out.reason} user=${user.id} tz=${user.timezone} sendHourLocal=${user.sendHourLocal} nowLocalMins=${nowLocalMins}`);
          return out;
        }

        // 2) Fetch recent articles (≤ 10 days)
        const tenDaysAgo = subDays(new Date(), 10);
        const recentRows = await db
          .select({
            id: articles.id,
            url: articles.url,
            publisher: articles.publisher,
            publishedAt: articles.publishedAt,
            title: articles.title,
            embedding: articles.embedding,
          })
          .from(articles)
          .where(gte(articles.publishedAt, tenDaysAgo))
          .orderBy(desc(articles.publishedAt))
          .limit(2000);

        // Exclude articles already sent to this user (last 30 days)
        const thirtyDaysAgo = subDays(new Date(), 30);
        const sentRows = await db
          .select({ articleId: clickLinks.articleId })
          .from(clickLinks)
          .where(and(eq(clickLinks.userId, user.id), gte(clickLinks.createdAt, thirtyDaysAgo)));
        const sentIds = new Set(sentRows.map(r => r.articleId));

        // Normalize into the shape expected by ranker (new Article shape)
        const toDomain = (u: string): string | undefined => {
          try { return new URL(u).host.replace(/^www\./, ''); } catch { return undefined; }
        };
        const recent: PersonalizationArticle[] = recentRows
          .filter((row) => !sentIds.has(row.id))
          .map((row) => ({
            id: row.id,
            title: row.title,
            url: row.url,
            publishedAt: row.publishedAt ?? new Date(),
            domain: toDomain(row.url),
            embedding: coerceVector(row.embedding),
          } as PersonalizationArticle));
        console.log(`[digest] user=${user.id} candidates=${recentRows.length} filteredSent=${sentRows.length} remaining=${recent.length}`);

        // 3) Rank and take top 5 (filter out items missing embeddings)
        const vec = coerceVector(user.profileVector) ?? new Array(1536).fill(0);
        const itemsForRanking = recent.filter((a) => Array.isArray(a.embedding) && a.embedding.length > 0);
        // Build simple preferences from userSources/userCreators in the future.
        const prefs: UserPreferences | undefined = undefined;
        const rankedItems = rankFromArticles(itemsForRanking, {
          base_vector: vec,
          vector: vec,
          context: {},
          v_plus: [],
          v_minus: [],
          blockedIds: [],
        } as unknown as UserState, prefs).slice(0, 5);

        if (rankedItems.length === 0) {
          const out = { status: 'skipped', reason: 'no_rankable_items', userId: user.id, recent: recent.length } as const;
          console.log(`[digest] ${out.reason} user=${user.id} recent=${recent.length}`);
          return out;
        }

        // 4) Build up to 6 WhatsApp messages: 1 greeting + 5 articles
        // Each article message: title \n summary (2 sentences) \n CTR link
        const greeting = 'Good morning, this is your Paperboy! Here is your daily digest:';
        type ArticleMessage = { articleId: string; body: string };
        const articleMessages: ArticleMessage[] = [];

        // Fetch text content only for top items to keep queries small
        const topIds = rankedItems.map(i => i.id);
        const bodies = topIds.length
          ? await db
              .select({ id: articles.id, textContent: articles.textContent })
              .from(articles)
              .where(inArray(articles.id, topIds))
          : [] as Array<{ id: string; textContent: string | null }>;
        const textById = new Map(bodies.map(b => [b.id, b.textContent] as const));

        for (const item of rankedItems) {
          const link = await createRedirectLink({
            userId: user.id,
            articleId: item.id,
            url: item.url,
          });

          // Ensure CTR links are created even if summarization API fails
          let summary = '';
          try {
            summary = await summarizeArticlesForDigest({
              title: item.title,
              text: textById.get(item.id) || undefined,
            });
          } catch {
            // Minimal fallback to avoid failing the entire digest
            summary = 'Summary unavailable.';
          }

          // Trim message to <= 1600 characters while preserving title and link
          const title = item.title?.slice(0, 300) || '';
          const buildMessage = (s: string) => `${title}\n${s}\n${link}`;
          let msg = buildMessage(summary);
          if (msg.length > 1600) {
            const budget = 1600 - (title.length + link.length + 2); // 2 newlines
            const safe = Math.max(0, budget - 3);
            const trimmed = summary.slice(0, safe).trimEnd() + '...';
            msg = buildMessage(trimmed);
          }
          articleMessages.push({ articleId: item.id, body: msg });
        }

        // 5) Send messages sequentially; record per-article Twilio SIDs; mark sent only if all succeed
        try {
          // Send greeting
          const greetRes = await sendWhatsAppMessage(user.whatsappNumber, greeting);
          console.log(`[digest] sent greeting sid=${greetRes.sid} user=${user.id}`);
          // Send each article message and store SID mapping
          for (let i = 0; i < articleMessages.length; i++) {
            const am = articleMessages[i];
            const res = await sendWhatsAppMessage(user.whatsappNumber, am.body);
            await db.insert(digestMessages).values({
              id: createId(),
              userId: user.id,
              articleId: am.articleId,
              messageSid: res.sid,
            });
            console.log(`[digest] sent article ${i + 1}/${articleMessages.length} sid=${res.sid} len=${am.body.length} user=${user.id}`);
          }
        } catch (err) {
          console.error('[digest] send error', err);
          const out = { status: 'partial_fail', userId: user.id, attempted: 1 + articleMessages.length } as const;
          return out;
        }

        // 6) Mark sent (update before returning)
        await db.update(users).set({ lastDigestAt: new Date() }).where(eq(users.id, user.id));
        const out = { status: 'sent', userId: user.id, items: rankedItems.length, sentMessages: 1 + articleMessages.length } as const;
        console.log(`[digest] sent user=${user.id} items=${rankedItems.length} messages=${1 + articleMessages.length}`);
        return out;
      });
    }
    return { message: `Processed ${allUsers.length} users for digests.` };
  }
); 

// JOB 3: Retention - clean up old digest_messages to keep table small and replies relevant
export const cleanupOldDigestMessages = inngest.createFunction(
  { id: 'cleanup-old-digest-messages' },
  { cron: '0 3 * * *' }, // daily at 03:00 UTC
  async () => {
    const cutoff = subDays(new Date(), 14);
    // Drizzle doesn't support DELETE with raw conditions easily; use sql tagged template
    await db.execute(sql`DELETE FROM digest_messages WHERE created_at < ${cutoff}`);
    return { message: 'Old digest_messages cleaned up' };
  }
);