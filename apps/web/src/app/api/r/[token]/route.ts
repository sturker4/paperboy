// apps/web/src/app/api/r/[token]/route.ts
import { db } from '@/lib/db';
import { clickLinks, clickEvents, articles, users } from '@/lib/db/schema';
import { eq } from 'drizzle-orm';
import { createId } from '@paralleldrive/cuid2';
import { createHash } from 'node:crypto';
import { click as applyClick } from 'paperboy-personalization';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function GET(
  request: Request,
  context: unknown
) {
  const token = (context as { params?: { token?: string } }).params?.token;
  if (typeof token !== 'string' || token.length === 0) {
    return new Response('Missing token', { status: 400 });
  }

  // Look up the link from click_links table
  const rows = await db
    .select()
    .from(clickLinks)
    .where(eq(clickLinks.token, token))
    .limit(1);

  if (!rows[0]) {
    return new Response('Invalid link', { status: 404 });
  }

  const link = rows[0];

  // Extract user-agent and IP (for optional hash) from the request headers
  const userAgent = request.headers.get('user-agent') || '';
  const forwardedFor = request.headers.get('x-forwarded-for') || '';
  const ipHash = forwardedFor
    ? createHash('sha256')
        .update(forwardedFor.split(',')[0].trim())
        .digest('hex')
    : null;

  // Detect unfurl/preview crawlers (Meta/WhatsApp, Facebook, Slack, Twitter, Telegram, Discord, LinkedIn)
  const ua = (userAgent || '').toLowerCase();
  const purpose = (request.headers.get('purpose') || request.headers.get('x-purpose') || '').toLowerCase();
  const isKnownPreviewUA = (
    ua.includes('whatsapp') ||
    ua.includes('facebookexternalhit') ||
    ua.includes('facebookcatalog') ||
    ua.includes('instagram') ||
    ua.includes('slackbot') ||
    ua.includes('twitterbot') ||
    ua.includes('telegrambot') ||
    ua.includes('discordbot') ||
    ua.includes('linkedinbot')
  );
  const isPrefetchHeader = purpose === 'prefetch' || purpose === 'preview';
  const isPreview = isKnownPreviewUA || isPrefetchHeader;

  // Additional guard: only count as a real click if UA looks like a real browser
  // Heuristic: mozilla + (chrome|safari|firefox|edg) or presence of sec-ch-ua header
  const secChUa = request.headers.get('sec-ch-ua') || '';
  const isLikelyBrowser = (
    ua.includes('mozilla') && (ua.includes('chrome') || ua.includes('safari') || ua.includes('firefox') || ua.includes('edg'))
  ) || !!secChUa;
  const countAsClick = !isPreview && isLikelyBrowser;

  // Only record real user clicks; skip known preview/unfurl and non-browser requests
  if (countAsClick) {
    await db.insert(clickEvents).values({
      id: createId(),
      token: link.token,
      userId: link.userId,
      articleId: link.articleId,
      userAgent,
      ipHash,
      isPreview: false,
      // ts will default to now()
    });
  }

  // On real user clicks, gently update the user's vector toward the article
  if (countAsClick) {
    const [articleRow] = await db
      .select()
      .from(articles)
      .where(eq(articles.id, link.articleId))
      .limit(1);

    const [userRow] = await db
      .select()
      .from(users)
      .where(eq(users.id, link.userId))
      .limit(1);

    if (articleRow && userRow && articleRow.embedding) {
      // Cast pgvector to number[]
      const articleEmbedding = articleRow.embedding as unknown as number[];
      const currentVector = (userRow.profileVector as unknown as number[]) ?? [];

      // Build a minimal UserState; we don’t persist v_plus/v_minus between requests
      const userState = {
        base_vector: currentVector,
        vector: currentVector,
        context: {},
        v_plus: [],
        v_minus: [],
      };

      // Apply a light “click” nudge (default weight 0.3 inside the package helper)
      try {
        const updatedState = applyClick(userState, articleEmbedding);
        if (Array.isArray(updatedState?.vector)) {
          await db
            .update(users)
            .set({ profileVector: updatedState.vector as unknown as number[] })
            .where(eq(users.id, link.userId));
        }
      } catch (e) {
        // Don’t block the redirect on feedback errors
        console.error('Vector update on click failed:', e);
      }
    }
  }

  // Redirect the user to the actual URL
  return Response.redirect(link.url, 302);
}
