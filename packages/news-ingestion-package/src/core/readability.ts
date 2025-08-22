import { Readability } from "@mozilla/readability";
import { parseHTML } from "linkedom";

/**
 * Parsed article content
 */
export interface ParsedContent {
  title: string;
  text: string;
}

/**
 * Extracts clean title and text content from HTML using Mozilla Readability
 * Removes ads, navigation, and other non-content elements
 * @param html - Raw HTML string
 * @returns Object with cleaned title and text content
 */
export function parseReadability(html: string): ParsedContent {
  const { document: doc } = parseHTML(html);
  const reader = new Readability(doc as any);
  const article = reader.parse();
  
  // Clean and normalize the extracted content
  const title = (article?.title || "").trim();
  const text = (article?.textContent || "")
    .replace(/\s+/g, " ") // Normalize whitespace
    .trim();
  
  return { title, text };
}
