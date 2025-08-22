import { NextResponse } from 'next/server';
import { createId } from '@paralleldrive/cuid2';
import { db } from '@/lib/db';
import { users } from '@/lib/db/schema';
import { createEmbedding } from '@/lib/openai';
import { l2Normalize } from 'paperboy-personalization';

export async function POST(request: Request) {
  try {
    const { whatsappNumber, interests } = await request.json();

    if (!whatsappNumber || !interests || !Array.isArray(interests) || interests.length === 0) {
      return NextResponse.json({ error: 'WhatsApp number and a list of interests are required.' }, { status: 400 });
    }

    // 1. Create an initial profile vector based on user's stated interests
    const interestsText = interests.join(', ');
    const initialEmbedding = await createEmbedding(interestsText);
    const initialVector = l2Normalize(initialEmbedding);

    // 2. Save the new user to the database
    const newUser = await db.insert(users).values({
      id: createId(),
      whatsappNumber: `whatsapp:${whatsappNumber}`, // Ensure E.164 format for Twilio
      profileVector: initialVector,
    }).returning();

    return NextResponse.json({ success: true, user: newUser[0] });

  } catch (error) {
    console.error('Onboarding error:', error);
    return NextResponse.json({ error: 'An internal server error occurred.' }, { status: 500 });
  }
}