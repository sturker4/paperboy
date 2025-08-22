import { inngest } from './client';
import { ingestOnce, type Article } from 'news-ingestion-package';
import { rankFromArticles } from 'paperboy-personalization';
import { db } from '@/lib/db';
import { articles, users } from '@/lib/db/schema';
import { sendWhatsAppMessage } from '@/lib/twilio';
import { summarizeArticlesForDigest } from '@/lib/openai';
import { sql, desc, gte } from 'drizzle-orm';
import { createId } from '@paralleldrive/cuid2';

// JOB 1: Fetch news every hour
export const ingestContent = inngest.createFunction(
  { id: 'ingest-content' },
  { cron: '0 * * * *' },
  async ({ step }) => {
    const processedArticles = await step.run("run-ingestion-pipeline", async (): Promise<Article[]> => {
      // Ask the ingestion package to return articles instead of writing to disk
      return await ingestOnce({ maxItems: 200, saveToFile: false });
    });

    if (processedArticles.length > 0) {
      await step.run("save-articles-to-db", async () => {
        const valuesToInsert = processedArticles.map(article => ({
          id: createId(),
          ...article,
          textContent: article.text, // map field names
        }));
        // Insert new articles, do nothing if URL conflict
        await db.insert(articles).values(valuesToInsert).onConflictDoNothing({ target: articles.url });
      });
    }
    return { message: `Ingested ${processedArticles.length} articles.` };
  }
);

// JOB 2: Send digests every morning
export const generateUserDigests = inngest.createFunction(
  { id: 'generate-user-digests' },
  { cron: '0 8 * * *' }, // 8 AM daily
  async ({ step }) => {
    const allUsers = await step.run("fetch-all-users", () => db.select().from(users));
    const recentArticles = await step.run("fetch-recent-articles", () => {
        const yesterday = new Date(Date.now() - 24 * 60 * 60 * 1000);
        return db.select().from(articles).where(gte(articles.createdAt, yesterday));
    });

    for (const user of allUsers) {
      await step.run(`process-digest-for-${user.id}`, async () => {
        const rankedItems = rankFromArticles(recentArticles, { vector: user.profileVector });
        const top5 = rankedItems.slice(0, 5);

        if (top5.length === 0) return;

        const summary = await summarizeArticlesForDigest(top5);
        const message = `Good morning! 📰 Here's your Paperboy digest:\n\n${summary}`;
        await sendWhatsAppMessage(user.whatsappNumber, message);
      });
    }
    return { message: `Sent digests to ${allUsers.length} users.` };
  }
); 