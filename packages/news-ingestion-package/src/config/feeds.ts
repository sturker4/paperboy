/**
 * RSS feed URLs organized by category
 * These are mainstream, stable news sources for reliable content ingestion
 */

// Group feeds by category to improve topical variety
export const CATEGORY_FEEDS: Record<string, string[]> = {
  general: [
    "https://feeds.reuters.com/reuters/topNews",
    "https://feeds.reuters.com/reuters/worldNews",
    "https://rss.nytimes.com/services/xml/rss/nyt/World.xml",
    "https://www.theguardian.com/world/rss",
    "https://www.aljazeera.com/xml/rss/all.xml",
    "http://feeds.bbci.co.uk/news/world/rss.xml",
    "https://apnews.com/hub/ap-top-news?utm_source=apnews.com&utm_medium=referral&utm_campaign=apnews_rss&utm_content=rss",
  ],
  business_tech: [
    "https://feeds.a.dj.com/rss/RSSWSJD.xml", // WSJ Tech
    "https://www.ft.com/world/rss",
    "https://www.theverge.com/rss/index.xml",
    "https://techcrunch.com/feed/",
    "https://www.axios.com/technology/rss.xml",
    "https://www.arstechnica.com/feed/",
    "https://feeds.reuters.com/reuters/technologyNews",
    "https://rss.nytimes.com/services/xml/rss/nyt/Technology.xml",
    "https://www.bloomberg.com/feeds/podcasts/etfeed.rss", // tech/business highlights
    "https://www.wired.com/feed/rss",
    "https://www.cnbc.com/id/100003114/device/rss/rss.html",
  ],
  sports: [
    "https://feeds.reuters.com/reuters/sportsNews",
    "https://www.espn.com/espn/rss/news",
    "http://feeds.bbci.co.uk/sport/rss.xml?edition=uk",
    "https://www.si.com/.rss/full/",
    "https://www.cbssports.com/rss/headlines/",
    "https://sports.yahoo.com/rss/",
  ],
  entertainment_arts: [
    "https://rss.nytimes.com/services/xml/rss/nyt/Arts.xml",
    "https://www.theguardian.com/culture/rss",
    "https://variety.com/feed/",
    "https://www.hollywoodreporter.com/feed/",
    "https://www.rollingstone.com/music/music-news/feed/",
    "https://www.vulture.com/rss/index.xml",
    "https://deadline.com/feed/",
    "https://ew.com/feed/",
    "https://www.billboard.com/feed/",
    "https://feeds.npr.org/1008/rss.xml", // NPR arts
  ],
  science_health: [
    "https://rss.nytimes.com/services/xml/rss/nyt/Science.xml",
    "https://rss.nytimes.com/services/xml/rss/nyt/Health.xml",
    "https://www.science.org/rss/current.xml",
    "https://www.nature.com/subjects/science.rss",
    "https://www.medscape.com/rss/siteindex.xml",
    "https://www.sciencedaily.com/rss/top/science.xml",
    "https://www.statnews.com/feed/",
    "https://www.medicalnewstoday.com/rss",
  ],
  travel_food: [
    "https://rss.nytimes.com/services/xml/rss/nyt/Travel.xml",
    "https://www.theguardian.com/travel/rss",
    "https://rss.nytimes.com/services/xml/rss/nyt/Food.xml",
    "https://www.bonappetit.com/feed/rss",
    "https://www.cntraveler.com/feed/rss",
    "https://www.lonelyplanet.com/news.rss",
    "https://www.eater.com/rss/index.xml",
    "https://www.seriouseats.com/rss",
  ],
  education: [
    "https://rss.nytimes.com/services/xml/rss/nyt/Education.xml",
    "https://www.edweek.org/feeds/all.rss",
    "https://www.insidehighered.com/rss/feed",
    "https://hechingerreport.org/feed/",
  ],
  international_english: [
    "https://www.dw.com/en/rss", // Deutsche Welle (EN)
    "https://www.france24.com/en/rss", // France 24 (EN)
    "https://www.euronews.com/rss?format=mrss", // Euronews (EN)
    "https://www.al-monitor.com/rss.xml", // Middle East (EN)
    "https://www.timesofisrael.com/feed/", // Israel (EN)
    "https://www.thehindu.com/news/feeder/default.rss", // India (EN)
    "https://indianexpress.com/section/india/feed/", // India (EN)
    "https://www.dawn.com/feed", // Pakistan (EN)
    "https://www.scmp.com/rss/91/feed", // South China Morning Post (EN)
    "https://www.japantimes.co.jp/feed/", // Japan Times (EN)
    "https://www.koreatimes.co.kr/www/rss/nation.xml", // Korea Times (EN)
    "https://www.bangkokpost.com/rss/data/topstories.xml", // Thailand (EN)
    "https://www.straitstimes.com/global/rss.xml", // Singapore (EN)
    "https://www.cbc.ca/cmlink/rss-world", // Canada (EN)
    "https://www.abc.net.au/news/feed/51120/rss.xml", // Australia (EN)
    "https://www.riotimesonline.com/brazil-news/feed/", // Brazil (EN)
    "https://www.batimes.com.ar/rss", // Buenos Aires Times (EN)
    "https://allafrica.com/tools/headlines/rdf/latest/headlines.rdf", // Africa (EN)
    "https://www.africanews.com/feed/", // AfricaNews (EN)
    "https://www.politico.eu/feed/", // Politico Europe (EN)
    "https://euobserver.com/rss", // EUobserver (EN)
  ],
  gaming: [
    "https://www.polygon.com/rss/index.xml",
    "https://www.pcgamer.com/rss/",
    "https://www.gamesradar.com/rss/",
    "https://www.eurogamer.net/feed",
    "https://kotaku.com/rss",
    "https://www.gamespot.com/feeds/news/",
  ],
  fashion_style: [
    "https://www.highsnobiety.com/rss",
    "https://hypebeast.com/feed",
    "https://fashionista.com/.rss/full/",
    "https://www.thecut.com/rss/index.xml",
    "https://www.gq.com/feed/rss",
    "https://www.dazeddigital.com/rss",
  ],
  automotive: [
    "https://www.caranddriver.com/rss/all.xml",
    "https://www.motortrend.com/feed/",
    "https://www.topgear.com/feeds/all",
    "https://jalopnik.com/rss",
    "https://www.autoblog.com/rss.xml",
    "https://www.roadandtrack.com/rss/all.xml",
  ],
};

// Optional topic-query feeds (Google News) for breadth
// These aggregate across many sources but may increase duplicates
export const QUERY_FEEDS: string[] = [
  "https://news.google.com/rss/search?q=arts&hl=en-US&gl=US&ceid=US:en",
  "https://news.google.com/rss/search?q=sports&hl=en-US&gl=US&ceid=US:en",
  "https://news.google.com/rss/search?q=travel&hl=en-US&gl=US&ceid=US:en",
  "https://news.google.com/rss/search?q=health&hl=en-US&gl=US&ceid=US:en",
  "https://news.google.com/rss/search?q=education&hl=en-US&gl=US&ceid=US:en",
  "https://news.google.com/rss/search?q=entertainment&hl=en-US&gl=US&ceid=US:en",
];

// Flattened list of all feeds for easy consumption
export const FEEDS: string[] = [
  ...Object.values(CATEGORY_FEEDS).flat(),
  ...QUERY_FEEDS,
];

/**
 * Get feeds for specific categories
 * @param categories - Array of category names to include
 * @returns Array of RSS feed URLs
 */
export function getFeedsByCategory(categories: string[]): string[] {
  const feeds: string[] = [];
  for (const category of categories) {
    if (CATEGORY_FEEDS[category]) {
      feeds.push(...CATEGORY_FEEDS[category]);
    }
  }
  return feeds;
}

/**
 * Get all available category names
 * @returns Array of category names
 */
export function getAvailableCategories(): string[] {
  return Object.keys(CATEGORY_FEEDS);
}
