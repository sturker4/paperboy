/**
 * Basic usage example for the news ingestion package
 * Run with: node examples/basic-usage.js
 */

import { ingestOnce, getFeedsByCategory } from '../dist/index.js';

// Set your OpenAI API key
process.env.OPENAI_API_KEY = 'your-openai-api-key-here';

async function main() {
  try {
    console.log('Starting news ingestion...');
    
    // Basic ingestion with default settings
    const result = await ingestOnce({
      maxItems: 10,  // Just get 10 articles for this example
      outputPath: './examples/sample-content.json'
    });
    
    console.log(`✅ Ingestion complete!`);
    console.log(`   Added: ${result.added} new articles`);
    console.log(`   Total: ${result.total} articles stored`);
    
  } catch (error) {
    console.error('❌ Ingestion failed:', error.message);
    process.exit(1);
  }
}

main();
