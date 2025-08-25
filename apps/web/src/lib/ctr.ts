// apps/web/src/lib/ctr.ts
import { db } from '@/lib/db';
import { clickLinks } from '@/lib/db/schema';
import { createId } from '@paralleldrive/cuid2';

const BASE_URL = process.env.PUBLIC_BASE_URL || process.env.NEXT_PUBLIC_SITE_URL;

/**
 * Creates a unique short token for (user, article, url),
 * stores it in click_links, and returns the redirect URL.
 */
export async function createRedirectLink(opts: {
  userId: string;
  articleId: string;
  url: string;
}) {
  if (!BASE_URL) {
    throw new Error('PUBLIC_BASE_URL (or NEXT_PUBLIC_SITE_URL) is not set');
  }
  const token = createId();
  await db.insert(clickLinks).values({
    token,
    userId: opts.userId,
    articleId: opts.articleId,
    url: opts.url,
  });
  return `${BASE_URL.replace(/\/$/, '')}/api/r/${token}`;
}
