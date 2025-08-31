import twilio from 'twilio';

// Initialize the Twilio client
const accountSid = process.env.TWILIO_ACCOUNT_SID;
const authToken = process.env.TWILIO_AUTH_TOKEN;
const client = twilio(accountSid, authToken);

/**
 * Sends a WhatsApp message from your Twilio number to a recipient.
 * @param to The recipient's WhatsApp number in E.164 format (e.g., 'whatsapp:+14155238886').
 * @param body The text of the message to send.
 * @returns A promise that resolves when the message is sent.
 */
export async function sendWhatsAppMessage(to: string, body: string): Promise<{ sid: string }> {
  try {
    const res = await client.messages.create({
      from: `whatsapp:${process.env.TWILIO_PHONE_NUMBER}`,
      to,
      body,
    });
    console.log(`WhatsApp message sent to ${to} sid=${res.sid}`);
    return { sid: res.sid };
  } catch (error) {
    console.error("Error sending WhatsApp message:", error);
    throw new Error("Failed to send message via Twilio.");
  }
}