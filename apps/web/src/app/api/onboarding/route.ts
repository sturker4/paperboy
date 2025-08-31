import { NextResponse } from 'next/server';
import { createId } from '@paralleldrive/cuid2';
import { db } from '@/lib/db';
import { users } from '@/lib/db/schema';
import { sendWhatsAppMessage } from '@/lib/twilio';
import { type OnboardingInput } from 'paperboy-personalization';
import { userSources, userCreators } from '@/lib/db/schema';
import { eq } from 'drizzle-orm';

export async function POST(request: Request) {
  try {
    const body = (await request.json()) as Partial<OnboardingInput> & { whatsappNumber?: string };
    const whatsappNumber = body.whatsappNumber || body.phoneNumber;

    // For web step, only phone is required. We will collect remaining fields via WhatsApp.
    if (!whatsappNumber) {
      return NextResponse.json({ error: 'WhatsApp number (or phoneNumber) is required.' }, { status: 400 });
    }

    // 1. Create an initial profile vector based on user's stated interests
    // Defer vector creation until WhatsApp completes interests
    const initialVector: number[] | null = null;

    // 2. Save the new user to the database
    const newUser = await db.insert(users).values({
      id: createId(),
      whatsappNumber: `whatsapp:${whatsappNumber}`, // Ensure E.164 format for Twilio
      profileVector: initialVector,
      timezone: body.timezone || null,
      sendHourLocal: typeof body.sendHourLocal === 'number' ? body.sendHourLocal : null,
      onboardingData: {
        firstName: body.firstName,
        lastName: body.lastName,
        age: body.age,
        phoneNumber: whatsappNumber,
        timezone: body.timezone,
        city: body.city,
        occupation: body.occupation,
        interests: [],
        hobbies: body.hobbies || [],
        websites: body.websites || [],
        creators: body.creators || [],
        sendHourLocal: body.sendHourLocal,
      } satisfies OnboardingInput,
    }).returning();

    const user = newUser[0];

    // 3. Persist websites (domains) and creators if provided
    const websites = Array.isArray(body.websites) ? body.websites : [];
    const creators = Array.isArray(body.creators) ? body.creators : [];

    if (websites.length) {
      const toDomain = (u: string): string | null => {
        try {
          const host = new URL(u.startsWith('http') ? u : `https://${u}`).host.toLowerCase();
          return host.replace(/^www\./, '');
        } catch {
          return null;
        }
      };
      const domains = Array.from(new Set(websites.map(toDomain).filter(Boolean) as string[]));
      if (domains.length) {
        await db.insert(userSources).values(domains.map((d) => ({ id: createId(), userId: user.id, domain: d })));
      }
    }

    if (creators.length) {
      const names = Array.from(new Set(creators.map((s) => s.trim()).filter(Boolean)));
      if (names.length) {
        await db.insert(userCreators).values(names.map((n) => ({ id: createId(), userId: user.id, name: n })));
      }
    }

    // 4. Kick off WhatsApp onboarding: ask first question and set onboardingStep
    try {
      type OnboardingStep = 'occupation' | 'interests' | 'hobbies' | 'websites' | 'creators' | 'city' | 'time';
      type OnboardingData = OnboardingInput & { onboardingStep?: OnboardingStep; onboardingCompletedAt?: string };
      const data = (user.onboardingData || {}) as OnboardingData;
      data.onboardingStep = 'occupation';
      await db.update(users).set({ onboardingData: data as unknown as object }).where(eq(users.id, user.id));

      const firstName = data.firstName || '';
      const greet = `Hey${firstName ? ' ' + firstName : ''}! Great to see you here! Let me ask you a few questions so I can tailor your digest. What is your current occupation?`;
      await sendWhatsAppMessage(user.whatsappNumber, greet);
    } catch (e) {
      console.error('Failed to send initial onboarding message:', e);
    }

    return NextResponse.json({ success: true, user });

  } catch (error) {
    console.error('Onboarding error:', error);
    return NextResponse.json({ error: 'An internal server error occurred.' }, { status: 500 });
  }
}