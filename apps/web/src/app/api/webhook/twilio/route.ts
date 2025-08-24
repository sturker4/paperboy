import { NextResponse } from 'next/server';
import twilio from 'twilio';
import { db } from '@/lib/db';
import { users } from '@/lib/db/schema';
import { eq } from 'drizzle-orm';
import { like } from 'paperboy-personalization';

// Twilio sends data as URL-encoded, not JSON.
// Use URLSearchParams for simple, built-in parsing.

// Ensure Node.js runtime for Twilio helper and crypto; avoid static optimization.
export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function POST(request: Request) {
  try {
    // Read raw body and parse as URL-encoded form fields
    const body = await request.text();
    const params = new URLSearchParams(body);

    // Validate Twilio signature when possible (recommended).
    // - We reconstruct the exact public URL Twilio hits using headers from Vercel.
    // - We pass the parsed form params object for x-www-form-urlencoded validation.
    const signature = request.headers.get('x-twilio-signature') ?? '';
    const proto = request.headers.get('x-forwarded-proto') ?? 'https';
    const host = request.headers.get('host') ?? '';
    const url = `${proto}://${host}/api/webhook/twilio`;
    const twilioAuthToken = process.env.TWILIO_AUTH_TOKEN ?? '';
    if (signature && twilioAuthToken) {
      const isValid = twilio.validateRequest(
        twilioAuthToken,
        signature,
        url,
        Object.fromEntries(params)
      );
      if (!isValid) {
        return NextResponse.json({ error: 'Invalid signature' }, { status: 403 });
      }
    }

    const fromNumber = params.get('From') ?? ''; // e.g., 'whatsapp:+1234567890'
    const message = (params.get('Body') ?? '').toLowerCase().trim();

    if (!fromNumber || !message) {
      return new Response('Invalid request', { status: 400 });
    }

    // 1. Find the user in the database
    const userResult = await db.select().from(users).where(eq(users.whatsappNumber, fromNumber)).limit(1);
    
    if (userResult.length === 0) {
      // You might want to send a message back saying the user is not recognized
      return new Response('User not found', { status: 404 });
    }

    const user = userResult[0];

    // 2. Parse the command (this is a simple example)
    // In a real app, you'd fetch the last digest articles to find the one they "liked"
    if (message.startsWith('like')) {
      // For this example, we'll simulate applying feedback with a generic "positive" vector
      // In a real scenario, you'd fetch the article vector they liked
      const likedArticleVector = new Array(1536).fill(0.1); // Placeholder vector

      const currentVector = user.profileVector ?? new Array(1536).fill(0);

      const nextState = like({
        base_vector: currentVector,
        vector: currentVector,
        context: {},
        v_plus: [],
        v_minus: [],
      }, likedArticleVector);

      const updatedVector = nextState.vector;

      // 3. Save the updated vector
      await db.update(users).set({ profileVector: updatedVector }).where(eq(users.id, user.id));
    }

    // Twilio expects an empty TwiML response to stop processing
    const twiml = `<?xml version="1.0" encoding="UTF-8"?><Response></Response>`;
    return new Response(twiml, { headers: { 'Content-Type': 'text/xml' } });

  } catch (error) {
    console.error('Twilio webhook error:', error);
    const twiml = `<?xml version="1.0" encoding="UTF-8"?><Response><Message><Body>Sorry, an error occurred.</Body></Message></Response>`;
    return new Response(twiml, { status: 500, headers: { 'Content-Type': 'text/xml' } });
  }
}