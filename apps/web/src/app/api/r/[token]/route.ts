// apps/web/src/app/api/r/[token]/route.ts
import { db } from '@/lib/db';
import { clickLinks, clickEvents } from '@/lib/db/schema';
import { eq } from 'drizzle-orm';
import { createId } from '@paralleldrive/cuid2';
import { createHash } from 'node:crypto';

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
  // Hash the IP if you want to store it anonymously; here’s a simple hash
  const ipHash = forwardedFor
    ? createHash('sha256')
        .update(forwardedFor.split(',')[0].trim())
        .digest('hex')
    : null;

  const isPreview = userAgent.toLowerCase().includes('whatsapp');

  // Insert a row into click_events
  await db.insert(clickEvents).values({
    id: createId(),
    token: link.token,
    userId: link.userId,
    articleId: link.articleId,
    userAgent,
    ipHash,
    isPreview,
    // ts will default to now()
  });

  // Redirect the user to the actual URL
  return Response.redirect(link.url, 302);
}
