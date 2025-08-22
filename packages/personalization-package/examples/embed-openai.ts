// Example only. Use environment variables for secrets.
// Node 18+ global fetch is assumed.

export async function embedWithOpenAI(texts: string[], apiKey: string, model = "text-embedding-3-small"): Promise<number[][]> {
  const r = await fetch("https://api.openai.com/v1/embeddings", {
    method: "POST",
    headers: {
      "Authorization": `Bearer ${apiKey}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({ input: texts, model }),
  });
  if (!r.ok) {
    const body = await r.text();
    throw new Error(`openai embeddings failed: ${r.status} ${body}`);
  }
  const json = await r.json();
  return (json?.data || []).map((d: any) => d.embedding as number[]);
}


