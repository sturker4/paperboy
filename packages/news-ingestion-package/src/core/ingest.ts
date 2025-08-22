/**
 * Main news ingestion orchestrator
 * Coordinates RSS parsing, HTML fetching, content extraction, and embedding
 */

import fs from "fs";
import path from "path";
import Parser from "rss-parser";
import { FEEDS } from "../config/feeds.js";
import { fetchHtml } from "./articleFetcher.js";
import { parseReadability } from "./readability.js";
import { embedBatch } from "./embed.js";
import { idFrom, normalizeUrl } from "../utils/index.js";
import type { 
  Article, 
  PartialArticle, 
  RssItem, 
  IngestionConfig, 
  IngestionResult 
} from "../types/index.js";

// Default configuration
const DEFAULT_CONFIG: Required<Omit<IngestionConfig, 'saveToFile'>> & { saveToFile: boolean } = {
  maxItems: 180,
  outputPath: path.join(process.cwd(), "data", "content.json"),
  minTextLength: 200,
  textSliceLength: 800,
  maxStoredItems: 3000,
  saveToFile: true,
  feeds: FEEDS,
};

/**
 * Reads existing articles from the output file
 * @param outputPath - Path to the JSON file
 * @returns Array of existing articles
 */
function readExisting(outputPath: string): Article[] {
  try {
    const raw = fs.readFileSync(outputPath, "utf8");
    return JSON.parse(raw || "[]");
  } catch {
    return [];
  }
}

/**
 * Writes articles to the output file
 * @param items - Array of articles to write
 * @param outputPath - Path to the JSON file
 */
function writeAll(items: Article[], outputPath: string): void {
  fs.mkdirSync(path.dirname(outputPath), { recursive: true });
  fs.writeFileSync(outputPath, JSON.stringify(items, null, 2), "utf8");
}

/**
 * Main ingestion function - processes RSS feeds and creates embeddings
 * @param config - Optional ingestion configuration
 * @returns Promise with ingestion results
 */
// Overloads to narrow return type based on saveToFile flag
export async function ingestOnce(config?: Partial<IngestionConfig> & { saveToFile?: true }): Promise<IngestionResult>;
export async function ingestOnce(config: Partial<IngestionConfig> & { saveToFile: false }): Promise<Article[]>;
export async function ingestOnce(
  config: Partial<IngestionConfig> = {}
): Promise<IngestionResult | Article[]> {
  // Merge configuration with defaults
  const finalConfig: typeof DEFAULT_CONFIG = {
    ...DEFAULT_CONFIG,
    maxItems: Number(process.env.INGEST_MAX_ITEMS) || DEFAULT_CONFIG.maxItems,
    ...config,
    // Default to true if saveToFile is not provided
    saveToFile: config.saveToFile ?? true,
  };

  const parser = new Parser();
  const existing = readExisting(finalConfig.outputPath);
  const existingById = new Map(existing.map(a => [a.id, a] as const));

  console.log(`Starting ingestion with ${existing.length} existing articles...`);

  // 1) Pull RSS items (shuffle feeds to reduce category bias)
  const feeds = (finalConfig.feeds?.length ? finalConfig.feeds : FEEDS).slice().sort(() => Math.random() - 0.5);
  const rssItems: RssItem[] = [];
  
  for (const feed of feeds) {
    try {
      const parsedFeed = await parser.parseURL(feed);
      const publisher = parsedFeed.title || new URL(feed).host;
      
      for (const item of parsedFeed.items || []) {
        const url = normalizeUrl(item.link || item.guid || "");
        if (!url) continue;
        
        rssItems.push({
          url,
          title: item.title || "",
          publisher,
          publishedAt: item.isoDate || item.pubDate || undefined,
        });
      }
    } catch (error) {
      // Silently ignore bad feeds - this is expected with some RSS feeds
      console.warn(`Failed to parse feed ${feed}:`, error);
    }
  }

  console.log(`Collected ${rssItems.length} RSS items from ${feeds.length} feeds`);

  // 2) Deduplicate and cap the number of items
  const seenUrl = new Set<string>();
  const deduped = rssItems.filter(item => {
    if (!item.url || seenUrl.has(item.url)) return false;
    seenUrl.add(item.url);
    return true;
  }).slice(0, finalConfig.maxItems * 2); // Fetch extra since some will fail parsing

  console.log(`Deduplicated to ${deduped.length} unique articles`);

  // 3) Fetch HTML and parse content in parallel batches (performance)
  const partials: PartialArticle[] = [];
  const batchSize = 10;

  for (let i = 0; i < deduped.length; i += batchSize) {
    const batch = deduped.slice(i, i + batchSize);

    const batchResults = await Promise.all(
      batch.map(async (item) => {
        const html = await fetchHtml(item.url);
        if (!html) return null;

        const { title: parsedTitle, text } = parseReadability(html);
        const title = parsedTitle || item.title || "";

        if (!title || !text || text.length < finalConfig.minTextLength) return null;

        const id = idFrom(item.url);
        if (existingById.has(id)) return null;

        return {
          id,
          url: item.url,
          publisher: item.publisher,
          publishedAt: item.publishedAt,
          title,
          text,
        } satisfies PartialArticle;
      })
    );

    for (const result of batchResults) {
      if (result) partials.push(result);
    }

    if (partials.length >= finalConfig.maxItems) break;
  }

  console.log(`Successfully parsed ${partials.length} new articles`);

  if (partials.length === 0) {
    console.log("No new articles to process");
    return finalConfig.saveToFile ? { added: 0, total: existing.length } : [];
  }

  // 4) Create embeddings (title + truncated text)
  const texts = partials.map(p => 
    `${p.title}\n\n${p.text.slice(0, finalConfig.textSliceLength)}`
  );
  
  console.log("Creating embeddings...");
  const vectors = await embedBatch(texts);

  // 5) Merge embeddings with articles
  const newArticles: Article[] = partials.map((partial, i) => ({
    ...partial,
    embedding: vectors[i] || [],
  }));

  if (!finalConfig.saveToFile) {
    // Caller will handle persistence; return processed articles
    console.log(`Ingestion complete: returning ${newArticles.length} new articles (no file write)`);
    return newArticles;
  }

  // Combine with existing articles and cap total storage, then write
  const merged = [...newArticles, ...existing].slice(0, finalConfig.maxStoredItems);
  writeAll(merged, finalConfig.outputPath);

  console.log(`Ingestion complete: ${newArticles.length} new articles added`);

  return {
    added: newArticles.length,
    total: merged.length,
  };
}

/**
 * Ingest articles using custom RSS feeds
 * @param feeds - Array of RSS feed URLs
 * @param config - Optional ingestion configuration
 * @returns Promise with ingestion results
 */
export async function ingestFromFeeds(
  feeds: string[],
  config: Partial<IngestionConfig> = {}
): Promise<IngestionResult> {
  return await ingestOnce({ ...config, feeds, saveToFile: true });
}
