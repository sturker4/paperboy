// apps/web/src/lib/openai.ts
import OpenAI from 'openai';

// Initialize the OpenAI client with your API key
const openai = new OpenAI({ apiKey: process.env.OPENAI_API_KEY! });

/**
 * Creates an embedding vector for a given text.
 * Keeps API usage simple and predictable for onboarding profile vectors.
 */
export async function createEmbedding(text: string): Promise<number[]> {
  const response = await openai.embeddings.create({
    model: 'text-embedding-3-small',
    input: text,
  });
  return response.data[0].embedding;
}

export async function summarizeArticlesForDigest(params: {
  title: string;
  text?: string; // optional body text if available
}): Promise<string> {
  const { title, text } = params;
  const body = (text || '').slice(0, 1500); // keep prompt compact

  const prompt = `You are summarizing a news item for a WhatsApp digest.
Return EXACTLY TWO sentences. Be clear, factual, neutral.
Title: ${title}
Body (optional): ${body}`;

  const res = await openai.chat.completions.create({
    model: 'gpt-4o',
    messages: [{ role: 'user', content: prompt }],
    temperature: 0.3,
  });

  const out = res.choices?.[0]?.message?.content?.trim() || '';
  // Guard: ensure two sentences max (simple heuristic).
  const sentences = out.split(/(?<=[.!?])\s+/).slice(0, 2).join(' ');
  return sentences;
}
