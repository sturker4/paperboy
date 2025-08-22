/**
 * Example showing how to use individual components
 * Run with: node examples/individual-components.js
 */

import { 
  fetchHtml, 
  parseReadability, 
  embedOne, 
  embedBatch, 
  normalizeUrl,
  idFrom 
} from '../dist/index.js';

// Set your OpenAI API key
process.env.OPENAI_API_KEY = 'your-openai-api-key-here';

async function main() {
  try {
    // Example 1: Fetch and parse a single article
    console.log('🌐 Fetching article content...');
    
    const url = 'https://www.reuters.com/technology/';
    const html = await fetchHtml(url);
    
    if (html) {
      const { title, text } = parseReadability(html);
      console.log(`Title: ${title}`);
      console.log(`Text length: ${text.length} characters`);
      console.log(`Preview: ${text.slice(0, 200)}...`);
    } else {
      console.log('Failed to fetch HTML content');
    }
    
    // Example 2: URL utilities
    console.log('\n🔧 URL utilities...');
    
    const messyUrl = 'https://example.com/article?utm_source=twitter&utm_medium=social#section1';
    const cleanUrl = normalizeUrl(messyUrl);
    const articleId = idFrom(cleanUrl);
    
    console.log(`Original: ${messyUrl}`);
    console.log(`Cleaned:  ${cleanUrl}`);
    console.log(`ID:       ${articleId}`);
    
    // Example 3: Create embeddings
    console.log('\n🤖 Creating embeddings...');
    
    // Single embedding
    const sampleText = "This is a sample news article about technology and innovation.";
    const embedding = await embedOne(sampleText);
    console.log(`Single embedding dimension: ${embedding.length}`);
    console.log(`First 5 values: [${embedding.slice(0, 5).map(v => v.toFixed(4)).join(', ')}]`);
    
    // Batch embeddings
    const texts = [
      "Technology news article about AI developments",
      "Sports news about the latest championship game",
      "Business news covering market trends and analysis"
    ];
    
    const embeddings = await embedBatch(texts);
    console.log(`Batch embeddings: ${embeddings.length} vectors created`);
    embeddings.forEach((emb, i) => {
      console.log(`  Text ${i + 1}: ${emb.length} dimensions`);
    });
    
  } catch (error) {
    console.error('❌ Example failed:', error.message);
    process.exit(1);
  }
}

main();
