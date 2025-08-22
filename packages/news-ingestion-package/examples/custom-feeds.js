/**
 * Example showing how to use specific RSS feeds and categories
 * Run with: node examples/custom-feeds.js
 */

import { 
  ingestFromFeeds, 
  getFeedsByCategory, 
  getAvailableCategories,
  CATEGORY_FEEDS 
} from '../dist/index.js';

// Set your OpenAI API key
process.env.OPENAI_API_KEY = 'your-openai-api-key-here';

async function main() {
  try {
    console.log('Available categories:');
    const categories = getAvailableCategories();
    categories.forEach(cat => {
      console.log(`  - ${cat}: ${CATEGORY_FEEDS[cat].length} feeds`);
    });
    
    console.log('\n📰 Ingesting from tech and gaming feeds only...');
    
    // Get feeds for specific categories
    const techFeeds = getFeedsByCategory(['business_tech', 'gaming']);
    console.log(`Using ${techFeeds.length} feeds from tech and gaming categories`);
    
    // Ingest from these specific feeds
    const result = await ingestFromFeeds(techFeeds, {
      maxItems: 15,
      outputPath: './examples/tech-gaming-content.json',
      minTextLength: 300
    });
    
    console.log(`✅ Tech/Gaming ingestion complete!`);
    console.log(`   Added: ${result.added} new articles`);
    console.log(`   Total: ${result.total} articles stored`);
    
    // Example with completely custom feeds
    console.log('\n🌍 Ingesting from custom international feeds...');
    
    const customFeeds = [
      'https://feeds.reuters.com/reuters/topNews',
      'https://www.bbc.co.uk/news/world/rss.xml',
      'https://www.aljazeera.com/xml/rss/all.xml'
    ];
    
    const result2 = await ingestFromFeeds(customFeeds, {
      maxItems: 10,
      outputPath: './examples/international-content.json'
    });
    
    console.log(`✅ International ingestion complete!`);
    console.log(`   Added: ${result2.added} new articles`);
    console.log(`   Total: ${result2.total} articles stored`);
    
  } catch (error) {
    console.error('❌ Ingestion failed:', error.message);
    process.exit(1);
  }
}

main();
