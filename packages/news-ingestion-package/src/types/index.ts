/**
 * Core types for the news ingestion package
 */

// Main article type with all fields including embeddings
export interface Article {
  id: string;
  url: string;
  publisher?: string;
  publishedAt?: string;
  title: string;
  text: string;
  embedding: number[];
}

// Article without embedding (used during processing)
export type PartialArticle = Omit<Article, "embedding"> & { raw?: any };

// RSS item from feed parsing
export interface RssItem {
  url: string;
  title?: string;
  publisher?: string;
  publishedAt?: string;
}

// Ingestion configuration options
export interface IngestionConfig {
  maxItems?: number;
  outputPath?: string;
  minTextLength?: number;
  textSliceLength?: number;
  maxStoredItems?: number;
  /**
   * When true, append new articles to the output file and return summary.
   * When false, do not write to file and instead return processed articles.
   * Default: true (preserves previous behavior)
   */
  saveToFile?: boolean;
  /** Optional override for feeds list used during ingestion */
  feeds?: string[];
}

// Ingestion result
export interface IngestionResult {
  added: number;
  total: number;
}

// Embedding configuration
export interface EmbeddingConfig {
  model?: string;
  apiKey?: string;
  batchSize?: number;
}
