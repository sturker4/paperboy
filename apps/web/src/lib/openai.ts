import OpenAI from 'openai';
// Accept any item with a title for summarization

// Initialize the OpenAI client with your API key
const openai = new OpenAI({
  apiKey: process.env.OPENAI_API_KEY,
});

/**
 * Creates an embedding vector for a given text.
 * @param text The text to create an embedding for.
 * @returns A promise that resolves to the embedding vector.
 */
export async function createEmbedding(text: string): Promise<number[]> {
  try {
    const response = await openai.embeddings.create({
      model: "text-embedding-3-small", // A cost-effective and performant model
      input: text,
    });
    return response.data[0].embedding;
  } catch (error) {
    console.error("Error creating embedding:", error);
    throw new Error("Failed to create embedding with OpenAI.");
  }
}

/**
 * Summarizes a list of articles for a user's digest.
 * @param articles An array of top-ranked articles.
 * @returns A promise that resolves to a string summary.
 */
export async function summarizeArticlesForDigest(
  items: Array<{ title: string }>
): Promise<string> {
  const titles = items.map((a, i) => `${i + 1}. ${a.title}`).join('\n');
  const prompt = `Write exactly TWO sentences summarizing the key themes across these headlines. Be clear, factual, and neutral. Do not exceed two sentences.\n\n${titles}`;
  const res = await openai.chat.completions.create({
    model: 'gpt-4o',
    messages: [{ role: 'user', content: prompt }],
    temperature: 0.3,
  });
  return res.choices[0].message.content ?? '';
}