/**
 * HTML content fetcher with timeout and proper headers
 */

/**
 * Fetches HTML content from a given URL with proper error handling
 * @param url - The URL to fetch HTML content from
 * @param timeoutMs - Timeout in milliseconds (default: 15000)
 * @returns The HTML content as string, or null if failed
 */
export async function fetchHtml(
  url: string, 
  timeoutMs: number = 15000
): Promise<string | null> {
  const ctrl = new AbortController();
  const timeout = setTimeout(() => ctrl.abort(), timeoutMs);
  
  try {
    const response = await fetch(url, {
      method: "GET",
      redirect: "follow", // Allow fetch to follow redirects
      signal: ctrl.signal,
      headers: {
        "user-agent": 
          "Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/121 Safari/537.36",
        "accept": 
          "text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8",
      },
    });
    
    if (!response.ok) return null;
    
    // Check if response is actually HTML
    const contentType = response.headers.get("content-type") ?? "";
    if (!contentType.includes("text/html")) return null;
    
    const html = await response.text();
    return html?.length ? html : null;
  } catch (error) {
    // Return null for any errors (timeout, network, etc.)
    return null;
  } finally {
    clearTimeout(timeout);
  }
}
