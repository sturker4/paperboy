import { NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { users } from '@/lib/db/schema';
import { eq } from 'drizzle-orm';
import { like } from 'paperboy-personalization';

// Twilio sends data as URL-encoded, not JSON
import { parse } from 'querystring';

export async function POST(request: Request) {
  try {
    const body = await request.text();
    const parsedBody = parse(body);

    const fromNumber = parsedBody.From as string; // e.g., 'whatsapp:+1234567890'
    const message = (parsedBody.Body as string).toLowerCase().trim();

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