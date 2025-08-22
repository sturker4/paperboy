/**
 * News Ingestion Package
 * A complete solution for RSS news parsing, content extraction, and embedding generation
 */

// Core functionality
export { ingestOnce, ingestFromFeeds } from './core/ingest.js';
export { fetchHtml } from './core/articleFetcher.js';
export { parseReadability } from './core/readability.js';
export { embedBatch, embedOne } from './core/embed.js';

// Configuration and utilities
export { 
  FEEDS, 
  CATEGORY_FEEDS, 
  QUERY_FEEDS, 
  getFeedsByCategory, 
  getAvailableCategories 
} from './config/feeds.js';
export { normalizeUrl, idFrom, nowIso } from './utils/index.js';

// Types
export type {
  Article,
  PartialArticle,
  RssItem,
  IngestionConfig,
  IngestionResult,
  EmbeddingConfig
} from './types/index.js';
export type { ParsedContent } from './core/readability.js';
