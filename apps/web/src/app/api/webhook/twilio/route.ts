// apps/web/src/app/api/webhook/twilio/route.ts
import { db } from '@/lib/db';
import { users } from '@/lib/db/schema';
import { eq } from 'drizzle-orm';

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
    if (msgLower === 'unsubscribe') {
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

    // (Optional) Reply-based like detection (no vector updates yet):
    // If the user replied “like” to a specific article message, Twilio includes reply context.
    // We ACK it now; you can wire up strong-like once you adopt per-article sends & store message SIDs.
    const repliedSid = params.get('OriginalRepliedMessageSid');
    if (repliedSid && msgLower === 'like') {
      // TODO (later): lookup repliedSid in your digest_messages table → find article → strong-like update
      return twiml('Got it — noted as “liked”. We’ll use this signal soon.');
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
