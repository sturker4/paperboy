/**
 * OpenAI embedding service with batching support
 */

import type { EmbeddingConfig } from '../types/index.js';

// Default configuration
const DEFAULT_CONFIG: Required<EmbeddingConfig> = {
  model: "text-embedding-3-small",
  apiKey: "",
  batchSize: 64,
};

/**
 * Creates embeddings for a single batch of texts
 * @param texts - Array of text strings to embed
 * @param config - Embedding configuration
 * @returns Array of embedding vectors
 */
async function embedOnce(
  texts: string[], 
  config: Required<EmbeddingConfig>
): Promise<number[][]> {
  if (!config.apiKey) {
    throw new Error("OPENAI_API_KEY is required for embeddings");
  }
  
  if (!texts.length) return [];
  
  const response = await fetch("https://api.openai.com/v1/embeddings", {
    method: "POST",
    headers: {
      "authorization": `Bearer ${config.apiKey}`,
      "content-type": "application/json",
    },
    body: JSON.stringify({ 
      model: config.model, 
      input: texts 
    }),
  });
  
  if (!response.ok) {
    const body = await response.text();
    throw new Error(`Embeddings API error: ${response.status} ${body}`);
  }
  
  const data = await response.json();
  return (data?.data || []).map((d: any) => d.embedding as number[]);
}

/**
 * Creates embeddings for multiple texts with automatic batching
 * @param texts - Array of text strings to embed
 * @param config - Optional embedding configuration
 * @returns Array of embedding vectors
 */
export async function embedBatch(
  texts: string[], 
  config: Partial<EmbeddingConfig> = {}
): Promise<number[][]> {
  // Merge with defaults and environment variables
  const finalConfig: Required<EmbeddingConfig> = {
    ...DEFAULT_CONFIG,
    apiKey: process.env.OPENAI_API_KEY || "",
    model: process.env.EMBEDDING_MODEL || DEFAULT_CONFIG.model,
    ...config,
  };
  
  const out: number[][] = [];
  
  // Process in batches to avoid API limits
  for (let i = 0; i < texts.length; i += finalConfig.batchSize) {
    const slice = texts.slice(i, i + finalConfig.batchSize);
    const vectors = await embedOnce(slice, finalConfig);
    out.push(...vectors);
  }
  
  return out;
}

/**
 * Creates an embedding for a single text
 * @param text - Text string to embed
 * @param config - Optional embedding configuration
 * @returns Single embedding vector
 */
export async function embedOne(
  text: string, 
  config: Partial<EmbeddingConfig> = {}
): Promise<number[]> {
  const [vector] = await embedBatch([text], config);
  return vector || [];
}
