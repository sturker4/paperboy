# News Ingestion Package

A complete, modular solution for RSS news parsing, content extraction, and embedding generation. Extract clean article content from 140+ news sources and generate semantic embeddings using OpenAI.

## Features

- 🗞️ **RSS Parsing**: Parse 140+ categorized news feeds from major outlets
- 🌐 **Content Extraction**: Clean HTML extraction using Mozilla Readability
- 🤖 **Embeddings**: Generate semantic embeddings via OpenAI API
- 📁 **File Storage**: Simple JSON file storage with deduplication
- 🔧 **Configurable**: Customizable limits, paths, and processing options
- 🏗️ **Modular**: Use individual components or the complete pipeline

## Quick Start

```bash
npm install news-ingestion-package
```

### Basic Usage

```typescript
import { ingestOnce } from 'news-ingestion-package';

// Set your OpenAI API key
process.env.OPENAI_API_KEY = 'your-api-key';

// Run complete ingestion pipeline
const result = await ingestOnce();
console.log(`Added ${result.added} new articles, total: ${result.total}`);
```

### Custom Configuration

```typescript
import { ingestOnce } from 'news-ingestion-package';

const result = await ingestOnce({
  maxItems: 50,                    // Limit new articles per run
  outputPath: './my-content.json', // Custom output file
  minTextLength: 300,              // Minimum article length
  textSliceLength: 1000,           // Text length for embeddings
  maxStoredItems: 5000             // Max total articles to keep
});
```

### Using Specific Feeds

```typescript
import { ingestFromFeeds, getFeedsByCategory } from 'news-ingestion-package';

// Use only tech feeds
const techFeeds = getFeedsByCategory(['business_tech']);
const result = await ingestFromFeeds(techFeeds);

// Or use custom feeds
const customFeeds = [
  'https://feeds.reuters.com/reuters/topNews',
  'https://rss.nytimes.com/services/xml/rss/nyt/World.xml'
];
const result2 = await ingestFromFeeds(customFeeds);
```

## API Reference

### Core Functions

#### `ingestOnce(config?)`
Main ingestion function that runs the complete pipeline.

**Parameters:**
- `config` (optional): `IngestionConfig` object

**Returns:** `Promise<IngestionResult>`

#### `ingestFromFeeds(feeds, config?)`
Ingest from specific RSS feeds.

**Parameters:**
- `feeds`: Array of RSS feed URLs
- `config` (optional): `IngestionConfig` object

**Returns:** `Promise<IngestionResult>`

### Individual Components

#### Content Extraction
```typescript
import { fetchHtml, parseReadability } from 'news-ingestion-package';

const html = await fetchHtml('https://example.com/article');
const { title, text } = parseReadability(html);
```

#### Embeddings
```typescript
import { embedBatch, embedOne } from 'news-ingestion-package';

// Single embedding
const vector = await embedOne('Some text to embed');

// Batch embeddings
const vectors = await embedBatch(['Text 1', 'Text 2', 'Text 3']);
```

#### Feed Management
```typescript
import { 
  FEEDS, 
  CATEGORY_FEEDS, 
  getFeedsByCategory, 
  getAvailableCategories 
} from 'news-ingestion-package';

// Get all feeds
console.log(FEEDS.length); // 140+ feeds

// Get available categories
const categories = getAvailableCategories();
// ['general', 'business_tech', 'sports', 'entertainment_arts', ...]

// Get feeds by category
const techFeeds = getFeedsByCategory(['business_tech', 'gaming']);
```

### Types

```typescript
interface Article {
  id: string;
  url: string;
  publisher?: string;
  publishedAt?: string;
  title: string;
  text: string;
  embedding: number[];
}

interface IngestionConfig {
  maxItems?: number;        // Default: 180
  outputPath?: string;      // Default: './data/content.json'
  minTextLength?: number;   // Default: 200
  textSliceLength?: number; // Default: 800
  maxStoredItems?: number;  // Default: 3000
}

interface IngestionResult {
  added: number;   // New articles added
  total: number;   // Total articles stored
}
```

## News Categories

The package includes feeds from these categories:

- **general**: Reuters, NYT World, Guardian, BBC, AP News
- **business_tech**: WSJ, TechCrunch, Verge, Wired, Bloomberg
- **sports**: ESPN, BBC Sport, Sports Illustrated, CBS Sports
- **entertainment_arts**: Variety, Rolling Stone, Billboard, NPR Arts
- **science_health**: Nature, Science Daily, STAT News, Medical News
- **international_english**: DW, France24, SCMP, Japan Times
- **gaming**: Polygon, PC Gamer, Kotaku, GameSpot
- **fashion_style**: Hypebeast, GQ, The Cut, Dazed
- **automotive**: Car & Driver, Top Gear, Jalopnik, Road & Track
- **travel_food**: NY Times Travel, Bon Appétit, Eater, Lonely Planet
- **education**: EdWeek, Inside Higher Ed, Hechinger Report

## Environment Variables

```bash
# Required for embeddings
OPENAI_API_KEY=your-openai-api-key

# Optional overrides
EMBEDDING_MODEL=text-embedding-3-small  # Default model
INGEST_MAX_ITEMS=180                    # Default max items
```

## Output Format

Articles are saved as JSON with this structure:

```json
[
  {
    "id": "a1b2c3d4e5f6g7h8",
    "url": "https://example.com/article",
    "publisher": "Example News",
    "publishedAt": "2024-01-15T10:30:00Z",
    "title": "Article Title",
    "text": "Clean article text content...",
    "embedding": [0.1, -0.2, 0.3, ...]
  }
]
```

## Error Handling

The package handles common errors gracefully:

- **Failed RSS feeds**: Skipped silently (some feeds may be temporarily down)
- **Failed HTML fetching**: Articles skipped, processing continues
- **Content extraction failures**: Articles with insufficient content are filtered out
- **API errors**: Clear error messages with HTTP status codes

## Performance

- **Batched embeddings**: Processes up to 64 texts per API call
- **Deduplication**: URL-based deduplication prevents duplicates
- **Timeout handling**: 15-second timeout for HTML fetching
- **Memory efficient**: Streams processing, doesn't load all content at once

## Requirements

- Node.js 18+
- OpenAI API key
- TypeScript support (included)

## License

MIT

## Contributing

1. Fork the repository
2. Create a feature branch
3. Make your changes
4. Add tests if applicable
5. Submit a pull request

## Changelog

### 1.0.0
- Initial release
- Complete RSS ingestion pipeline
- OpenAI embedding integration
- 140+ news source feeds
- Modular architecture
