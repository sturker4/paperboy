// apps/web/src/app/api/webhook/twilio/route.ts
import { db } from '@/lib/db';
import { users, digestMessages, articles, userSources, userCreators } from '@/lib/db/schema';
import { eq } from 'drizzle-orm';
import { strongLike, type OnboardingInput, l2Normalize } from 'paperboy-personalization';
import { createEmbedding } from '@/lib/openai';
import { createId } from '@paralleldrive/cuid2';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

function parseTimeToMinutes(s: string): number | null {
  // supports: "7:30am", "7:30 pm", "18:45"
  const m = s.trim().match(/^(\d{1,2}):(\d{2})(\s*[ap]m)?$/i);
  if (!m) return null;
  let hour = parseInt(m[1], 10);
  const minute = parseInt(m[2], 10);
  const ampm = (m[3] || '').replace(/\s+/g, '').toLowerCase();
  if (minute < 0 || minute > 59) return null;
  if (ampm) {
    if (hour < 1 || hour > 12) return null;
    if (ampm === 'pm' && hour < 12) hour += 12;
    if (ampm === 'am' && hour === 12) hour = 0;
  } else {
    if (hour < 0 || hour > 23) return null;
  }
  return hour * 60 + minute;
}

function twiml(message: string) {
  return new Response(
    `<?xml version="1.0" encoding="UTF-8"?><Response><Message><Body>${message}</Body></Message></Response>`,
    { headers: { 'Content-Type': 'text/xml' } }
  );
}

export async function POST(request: Request) {
  try {
    // Twilio posts x-www-form-urlencoded
    const rawBody = await request.text();
    const params = new URLSearchParams(rawBody);

    // Keep your existing Twilio signature verification here (don’t remove):
    // e.g. verifyTwilioSignature(request, rawBody);  // <-- your existing code

    const fromNumber = params.get('From') || '';
    const bodyRaw = params.get('Body') || '';
    const msg = bodyRaw.trim();
    const msgLower = msg.toLowerCase();

    if (!fromNumber) {
      return new Response('Invalid request', { status: 400 });
    }

    // Locate user
    const userRows = await db
      .select()
      .from(users)
      .where(eq(users.whatsappNumber, fromNumber))
      .limit(1);

    if (!userRows.length) {
      return twiml("We couldn’t find your account. Please sign up on the web first.");
    }
    const user = userRows[0];

    // STOP → unsubscribe
    if (msgLower === 'stop') {
      //await db.update(users).set({ isActive: false }).where(eq(users.id, user.id));
      // (above line is intentionally explicit to communicate intent; use { isActive: false } )
      await db.update(users).set({ isActive: false }).where(eq(users.id, user.id));
      return twiml('You have been unsubscribed. Send START to resume your daily digest.');
    }

    // START → resubscribe
    if (msgLower === 'start') {
      await db.update(users).set({ isActive: true }).where(eq(users.id, user.id));
      return twiml('Welcome back! You will start receiving your daily digest again.');
    }

    // time HH:MM (am/pm or 24h)
    if (msgLower.startsWith('time ')) {
      const timeStr = msgLower.slice(5).trim(); // after 'time '
      const mins = parseTimeToMinutes(timeStr);
      if (mins == null) {
        return twiml('Sorry, I didn’t recognize that time. Try “time 7:30am” or “time 18:45”.');
      }
      await db.update(users).set({ sendHourLocal: mins }).where(eq(users.id, user.id));
      // Echo back in a friendly format
      const hh = String(Math.floor(mins / 60)).padStart(2, '0');
      const mm = String(mins % 60).padStart(2, '0');
      return twiml(`Okay! I’ll send your digest around ${hh}:${mm}.`);
    }

    function isSingleLikeEmoji(s: string) {
      const trimmed = s.trim();
      const set = new Set(['👍', '❤️', '❤', '♥️', '♥']);
      return set.has(trimmed);
    }

    // Reply-based strong-like on single like emoji
    const repliedSid = params.get('OriginalRepliedMessageSid');
    if (repliedSid && isSingleLikeEmoji(msg)) {
      const dm = await db.select().from(digestMessages).where(eq(digestMessages.messageSid, repliedSid)).limit(1);
      if (dm.length) {
        const { userId, articleId } = dm[0];
        const [u] = await db.select().from(users).where(eq(users.id, userId)).limit(1);
        const [a] = await db.select().from(articles).where(eq(articles.id, articleId)).limit(1);
        if (u && a && a.embedding) {
          const current = (u.profileVector as unknown as number[]) ?? [];
          const item = a.embedding as unknown as number[];
          const next = strongLike({ base_vector: current, vector: current, context: {}, v_plus: [], v_minus: [] }, item);
          if (Array.isArray(next?.vector)) {
            await db.update(users).set({ profileVector: next.vector as unknown as number[] }).where(eq(users.id, userId));
          }
        }
        return twiml('❤️ Noted! I’ll send you more like this.');
      } else {
        // No mapping found (likely too old due to retention). Ask for a recent like.
        return twiml('Please like a more recent message so I can learn from it.');
      }
    }

    // ==== Onboarding via WhatsApp (linear flow) ====
    // We collect remaining OnboardingInput fields step-by-step and store progress in users.onboardingData.
    type OnboardingStep = 'occupation' | 'interests' | 'hobbies' | 'websites' | 'creators' | 'city' | 'time';
    type OnboardingData = OnboardingInput & { onboardingStep?: OnboardingStep; onboardingCompletedAt?: string };
    const data = (user.onboardingData || {}) as OnboardingData;

    // Completion gate: if onboarding previously completed, skip the flow
    const completed = !!data.onboardingCompletedAt || (
      user.profileVector && typeof user.sendHourLocal === 'number' &&
      Array.isArray(data.interests) && data.interests.length > 0 &&
      Array.isArray(data.hobbies) && data.hobbies.length > 0 &&
      Array.isArray(data.websites) && data.websites.length > 0 &&
      Array.isArray(data.creators) && data.creators.length > 0 &&
      !!data.occupation && !!data.city
    );
    if (completed) {
      // Fall through to help or future commands; onboarding should not run again
      return twiml('You are all set! Reply LIKE 👍 on any story to teach me, or TIME HH:MM to adjust send time.');
    }

    // Helpers to parse lists and normalize domains
    const parseList = (s: string): string[] => Array.from(new Set(s.split(/[\n,]+/).map(t => t.trim()).filter(Boolean)));
    const toDomains = (xs: string[]): string[] => Array.from(new Set(xs.map((u) => {
      try { const host = new URL(u.startsWith('http') ? u : `https://${u}`).host.toLowerCase(); return host.replace(/^www\./, ''); } catch { return ''; }
    }).filter(Boolean)));

    // Compute which fields are already filled
    const isFilled = {
      occupation: !!data.occupation,
      interests: Array.isArray(data.interests) && data.interests.length > 0,
      hobbies: Array.isArray(data.hobbies) && data.hobbies.length > 0,
      websites: Array.isArray(data.websites) && data.websites.length > 0,
      creators: Array.isArray(data.creators) && data.creators.length > 0,
      city: !!data.city,
      sendHourLocal: typeof user.sendHourLocal === 'number',
    } as const;

    const nextStep = (): string | null => {
      if (!isFilled.occupation) return 'occupation';
      if (!isFilled.interests) return 'interests';
      if (!isFilled.hobbies) return 'hobbies';
      if (!isFilled.websites) return 'websites';
      if (!isFilled.creators) return 'creators';
      if (!isFilled.city) return 'city';
      if (!isFilled.sendHourLocal) return 'time';
      return null;
    };

    // If we were awaiting an answer, record it now
    const awaiting = data.onboardingStep as OnboardingStep | undefined;
    if (awaiting === 'occupation') {
      data.occupation = msg;
    } else if (awaiting === 'interests') {
      data.interests = parseList(msg);
    } else if (awaiting === 'hobbies') {
      data.hobbies = parseList(msg);
    } else if (awaiting === 'websites') {
      const domains = toDomains(parseList(msg));
      data.websites = domains;
      if (domains.length) {
        const existing = await db.select().from(userSources).where(eq(userSources.userId, user.id));
        const have = new Set(existing.map(r => r.domain));
        const toInsert = domains.filter(d => !have.has(d));
        if (toInsert.length) {
          await db.insert(userSources).values(toInsert.map(d => ({ id: createId(), userId: user.id, domain: d })));
        }
      }
    } else if (awaiting === 'creators') {
      const creators = parseList(msg);
      data.creators = creators;
      if (creators.length) {
        const existing = await db.select().from(userCreators).where(eq(userCreators.userId, user.id));
        const have = new Set(existing.map(r => r.name));
        const toInsert = creators.filter(n => !have.has(n));
        if (toInsert.length) {
          await db.insert(userCreators).values(toInsert.map(n => ({ id: createId(), userId: user.id, name: n })));
        }
      }
    } else if (awaiting === 'city') {
      data.city = msg;
    }

    if (awaiting) {
      await db.update(users).set({ onboardingData: data as unknown as object }).where(eq(users.id, user.id));
    }

    const step = nextStep();
    if (step === 'occupation') {
      data.onboardingStep = 'occupation';
      await db.update(users).set({ onboardingData: data as unknown as object }).where(eq(users.id, user.id));
      return twiml(`Hey${data.firstName ? ' ' + data.firstName : ''}! Great to see you here! Let me ask you a few questions so I can tailor your digest. What is your current occupation?`);
    }
    if (step === 'interests') {
      data.onboardingStep = 'interests';
      await db.update(users).set({ onboardingData: data as unknown as object }).where(eq(users.id, user.id));
      return twiml('Great! Tell me some of your interests (comma separated).');
    }
    if (step === 'hobbies') {
      data.onboardingStep = 'hobbies';
      await db.update(users).set({ onboardingData: data as unknown as object }).where(eq(users.id, user.id));
      return twiml('Interesting. What about your hobbies? (comma separated)');
    }
    if (step === 'websites') {
      data.onboardingStep = 'websites';
      await db.update(users).set({ onboardingData: data as unknown as object }).where(eq(users.id, user.id));
      return twiml('Nice! Any favorite news websites or domains? (comma separated, e.g., nytimes.com, ft.com)');
    }
    if (step === 'creators') {
      data.onboardingStep = 'creators';
      await db.update(users).set({ onboardingData: data as unknown as object }).where(eq(users.id, user.id));
      return twiml('Awesome. Any favorite authors or podcasters? (comma separated)');
    }
    if (step === 'city') {
      data.onboardingStep = 'city';
      await db.update(users).set({ onboardingData: data as unknown as object }).where(eq(users.id, user.id));
      return twiml('Got it. What city are you in?');
    }
    if (step === 'time') {
      data.onboardingStep = 'time';
      await db.update(users).set({ onboardingData: data as unknown as object }).where(eq(users.id, user.id));
      return twiml('Finally, what time should I send your daily digest? Reply like: time 7:30am');
    }

    // Finalize: embed interests if profile vector missing and interests provided
    if (Array.isArray(data.interests) && data.interests.length > 0 && !user.profileVector) {
      try {
        const embedding = await createEmbedding(data.interests.join(', '));
        const vec = l2Normalize(embedding);
        await db.update(users).set({ profileVector: vec }).where(eq(users.id, user.id));
      } catch (e) {
        console.error('Embedding error on finalize:', e);
      }
    }
    if (data.onboardingStep) {
      data.onboardingStep = undefined;
      data.onboardingCompletedAt = new Date().toISOString();
      await db.update(users).set({ onboardingData: data as unknown as object }).where(eq(users.id, user.id));
    }

    // Help text (fallback)
    return twiml(
      'Commands:\n' +
      'STOP – unsubscribe\n' +
      'START – resubscribe\n' +
      'time HH:MM – set your send time (e.g., time 7:30am)'
    );
  } catch (err) {
    console.error('Twilio webhook error:', err);
    return twiml('Sorry, an error occurred.');
  }
}
